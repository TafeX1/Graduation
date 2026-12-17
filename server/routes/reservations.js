import express from 'express'
import { db } from '../db.js'
import { requireAuth } from '../middleware.js'
import { formatBookRow } from './books.js'
import { hasUserOverdue } from './borrowings.js'

const router = express.Router()

function todayISO() {
    return new Date().toISOString().slice(0, 10)
}

function addDaysISO(days) {
    const d = new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
}

function formatArabicDate(isoDate) {
    const d = isoDate ? new Date(isoDate) : new Date()
    if (Number.isNaN(d.getTime())) return isoDate || ''
    return new Intl.DateTimeFormat('ar-EG', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(d)
}

function formatReservationRow(row) {
    const statusLabelMap = {
        ready: 'جاهز للاستلام',
        waiting: 'قائمة الانتظار',
        expired: 'منتهي الصلاحية',
    }

    return {
        id: row.reservationID,
        bookId: row.booksID,
        title: row.title,
        author: row.author,
        coverBg: row.cover_bg,
        coverImage: row.cover_image || '',
        reservedAt: `تاريخ الحجز: ${formatArabicDate(row.reserved_at)}`,
        status: row.status,
        statusLabel: statusLabelMap[row.status] || 'قائمة الانتظار',
        note: row.note || '',
    }
}

router.get('/my/reservations', requireAuth, async (req, res) => {
    const rows = await db.all(
        `SELECT r.*, b.title, b.author, b.cover_bg, b.cover_image
         FROM reservations r
         JOIN books b ON b.booksID = r.booksID
         WHERE r.usersID = ?
         ORDER BY r.reservationID DESC`,
        req.user.usersID
    )

    return res.json({
        reservations: rows.map(formatReservationRow),
    })
})

router.post('/my/reservations', requireAuth, async (req, res) => {
    if (await hasUserOverdue(req.user.usersID)) {
        return res.status(403).json({
            error: 'عضويتك موقوفة مؤقتاً لوجود كتاب متأخر — يرجى مراجعة مسؤول المكتبة لتسوية الغرامة أولاً',
        })
    }

    const bookId = Number(req.body?.bookId)
    const book = await db.get(`SELECT * FROM books WHERE booksID = ?`, bookId)
    if (!book) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }

    const existing = await db.get(
        `SELECT reservationID FROM reservations
         WHERE usersID = ? AND booksID = ? AND status IN ('ready', 'waiting')`,
        req.user.usersID,
        bookId
    )

    if (existing) {
        return res.status(409).json({ error: 'لديك حجز قائم بالفعل لهذا الكتاب' })
    }

    const status = book.available_copies > 0 ? 'ready' : 'waiting'
    const note =
        status === 'ready'
            ? 'نسختك محجوزة في مكتب الإعارة المركزي لمدة 48 ساعة قادمة.'
            : 'سيتم إشعارك فور توفر نسخة.'

    const result = await db.run(
        `INSERT INTO reservations (usersID, booksID, reserved_at, status, note)
         VALUES (?, ?, ?, ?, ?)`,
        req.user.usersID,
        bookId,
        todayISO(),
        status,
        note
    )

    const row = await db.get(
        `SELECT r.*, b.title, b.author, b.cover_bg, b.cover_image
         FROM reservations r JOIN books b ON b.booksID = r.booksID
         WHERE r.reservationID = ?`,
        result.lastInsertRowid
    )

    return res.status(201).json({ reservation: formatReservationRow(row) })
})

router.delete('/my/reservations/:id', requireAuth, async (req, res) => {
    const id = Number(req.params.id)
    const result = await db.run(
        `DELETE FROM reservations WHERE reservationID = ? AND usersID = ?`,
        id,
        req.user.usersID
    )

    if (result.changes === 0) {
        return res.status(404).json({ error: 'الحجز غير موجود' })
    }
    return res.json({ deleted: true })
})

router.post('/my/reservations/:id/pickup', requireAuth, async (req, res) => {
    if (await hasUserOverdue(req.user.usersID)) {
        return res.status(403).json({
            error: 'يرجى تسوية الغرامة لدى مسؤول المكتبة أولاً قبل استلام أي كتاب',
        })
    }

    const id = Number(req.params.id)
    const resRow = await db.get(
        `SELECT * FROM reservations WHERE reservationID = ? AND usersID = ?`,
        id,
        req.user.usersID
    )

    if (!resRow) {
        return res.status(404).json({ error: 'الحجز غير موجود' })
    }

    const book = await db.get(`SELECT * FROM books WHERE booksID = ?`, resRow.booksID)
    if (!book || book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخة متاحة للاستلام حالياً' })
    }

    const existingBorrow = await db.get(
        `SELECT borrowID, status FROM borrowings
         WHERE usersID = ? AND booksID = ? AND time_return_data IS NULL`,
        req.user.usersID,
        book.booksID
    )
    if (existingBorrow) {
        return res.status(409).json({
            error:
                existingBorrow.status === 'قيد المراجعة'
                    ? 'لديك طلب استعارة قيد المراجعة لهذا الكتاب بالفعل'
                    : 'هذا الكتاب مستعار لديك بالفعل حالياً',
        })
    }

    const settingRow = await db.get(
        `SELECT setting_value FROM library_settings WHERE setting_key = 'loan_duration'`
    )
    const duration = Math.min(14, Math.max(1, Number(settingRow?.setting_value) || 14))

    await db.run(`DELETE FROM reservations WHERE reservationID = ?`, id)

    const borrowResult = await db.run(
        `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
         VALUES (?, ?, ?, ?, 'قيد المراجعة', 0)`,
        req.user.usersID,
        book.booksID,
        todayISO(),
        addDaysISO(duration)
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (NULL, 'admin', ?, 'borrowing', 0)`,
        `طلب استلام حجز من ${req.user.users_name} لكتاب "${book.title}"`
    )

    return res.json({
        pickedUp: true,
        borrowId: borrowResult.lastInsertRowid,
        book: formatBookRow(book),
        message: 'تم إرسال طلب الاستلام لمسؤول المكتبة للموافقة وتسليم النسخة',
    })
})

export default router
