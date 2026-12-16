import express from 'express'
import { db } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware.js'
import { formatBookRow } from './books.js'

const router = express.Router()

function todayISO() {
    return new Date().toISOString().slice(0, 10)
}

function addDaysISO(baseISO, days) {
    const d = baseISO ? new Date(baseISO) : new Date()
    d.setDate(d.getDate() + days)
    return d.toISOString().slice(0, 10)
}

function formatArabicDate(isoDate) {
    if (!isoDate) return ''
    const d = new Date(isoDate)
    if (Number.isNaN(d.getTime())) return isoDate
    return new Intl.DateTimeFormat('ar-EG', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(d)
}

function getLoanDurationDays() {
    const row = db.prepare(`SELECT setting_value FROM library_settings WHERE setting_key = 'loan_duration'`).get()
    return Math.max(1, Number(row?.setting_value) || 14)
}

function promoteNextReservationIfAny(bookId) {
    const book = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)
    if (!book || book.available_copies <= 0) return

    const waiting = db
        .prepare(
            `SELECT * FROM reservations WHERE booksID = ? AND status = 'waiting' ORDER BY reservationID ASC LIMIT 1`
        )
        .get(bookId)

    if (!waiting) return

    db.prepare(
        `UPDATE reservations
         SET status = 'ready', note = 'أصبح الكتاب متاحاً! نسختك محجوزة في مكتب الإعارة لمدة 48 ساعة.'
         WHERE reservationID = ?`
    ).run(waiting.reservationID)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'reservations', 0)`
    ).run(waiting.usersID, `كتاب "${book.title}" أصبح جاهزاً للاستلام`)
}

function formatReaderActiveBorrow(row) {
    const today = new Date()
    const due = new Date(row.due_date)
    const rental = new Date(row.time_rental_data)
    const diffMs = due.getTime() - today.getTime()
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24))
    const totalMs = Math.max(1, due.getTime() - rental.getTime())
    const elapsedMs = Math.max(0, today.getTime() - rental.getTime())
    const pct = Math.min(100, Math.max(5, Math.round((elapsedMs / totalMs) * 100)))

    let status = 'سارية'
    let statusLabel = row.renewed ? 'سارية (تم التجديد)' : 'سارية'
    let dueText = `تاريخ الاستحقاق: ${formatArabicDate(row.due_date)} (متبقي ${Math.max(1, diffDays)} أيام)`
    let progress = pct
    let progressLabel = `${pct}% من المدة`
    let remainingLabel = `${Math.max(1, diffDays)} أيام متبقية`

    if (diffDays < 0) {
        const lateDays = Math.abs(diffDays)
        status = 'متأخر'
        statusLabel = `متأخر عن الموعد • ${lateDays} أيام`
        dueText = `انتهى الموعد في ${formatArabicDate(row.due_date)} • غرامة مستحقة: ${lateDays * 5} ر.س`
        progress = 100
        progressLabel = 'متأخر'
        remainingLabel = `${lateDays} أيام تأخير`
    } else if (diffDays <= 1) {
        status = 'قريب الاستحقاق'
        statusLabel = diffDays === 0 ? 'يستحق الإرجاع اليوم' : 'يستحق الإرجاع غداً'
        dueText = `موعد الإرجاع: ${formatArabicDate(row.due_date)}`
        progress = Math.max(85, pct)
        progressLabel = `${progress}% من المدة`
        remainingLabel = diffDays === 0 ? 'اليوم آخر موعد' : 'متبقي يوم واحد'
    }

    return {
        id: row.borrowID,
        bookId: row.booksID,
        title: row.title,
        author: row.author,
        coverBg: row.cover_bg,
        status,
        statusLabel,
        dueText,
        progress,
        progressLabel,
        remainingLabel,
        renewed: Boolean(row.renewed),
    }
}

function formatReaderHistoryBorrow(row) {
    return {
        id: row.borrowID,
        bookId: row.booksID,
        title: row.title,
        author: row.author,
        coverBg: row.cover_bg,
        returnedDate: `تم الإرجاع في ${formatArabicDate(row.time_return_data)}`,
    }
}

function formatAdminActiveLoan(row) {
    const parts = (row.users_name || '').trim().split(' ')
    const initials = `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}` || 'م'
    const isLate = new Date(row.due_date).getTime() < new Date().setHours(0, 0, 0, 0)

    return {
        id: row.borrowID,
        initials,
        user: row.users_name,
        memberId: String(1000 + row.usersID),
        book: row.title,
        category: row.category,
        borrowDate: formatArabicDate(row.time_rental_data),
        dueDate: formatArabicDate(row.due_date),
        late: isLate,
    }
}

// --- Reader Routes ---

router.get('/my/borrowings', requireAuth, (req, res) => {
    const rows = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg
             FROM borrowings br
             JOIN books b ON b.booksID = br.booksID
             WHERE br.usersID = ?
             ORDER BY br.borrowID DESC`
        )
        .all(req.user.usersID)

    const active = rows.filter((r) => !r.time_return_data).map(formatReaderActiveBorrow)
    const history = rows.filter((r) => Boolean(r.time_return_data)).map(formatReaderHistoryBorrow)

    return res.json({ active, history })
})

router.post('/my/borrowings', requireAuth, (req, res) => {
    const bookId = Number(req.body?.bookId)
    const book = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)

    if (!book) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة حالياً، يمكنك الحجز في قائمة الانتظار' })
    }

    const duration = getLoanDurationDays()
    const borrowDate = todayISO()
    const dueDate = addDaysISO(borrowDate, duration)

    db.prepare(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`).run(bookId)

    const result = db
        .prepare(
            `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
             VALUES (?, ?, ?, ?, 'سارية', 0)`
        )
        .run(req.user.usersID, bookId, borrowDate, dueDate)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`
    ).run(req.user.usersID, `تم تسجيل استعارة كتاب "${book.title}" بنجاح`)

    const createdRow = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg
             FROM borrowings br JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ?`
        )
        .get(result.lastInsertRowid)
    const updatedBook = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)

    return res.status(201).json({
        borrow: formatReaderActiveBorrow(createdRow),
        book: formatBookRow(updatedBook),
    })
})

router.patch('/my/borrowings/:id/renew', requireAuth, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT * FROM borrowings WHERE borrowID = ? AND usersID = ? AND time_return_data IS NULL`
        )
        .get(id, req.user.usersID)

    if (!row) {
        return res.status(404).json({ error: 'سجل الاستعارة غير موجود' })
    }
    if (row.renewed) {
        return res.status(400).json({ error: 'تم تجديد هذه الاستعارة مسبقاً' })
    }

    const baseDate = new Date(row.due_date) > new Date() ? row.due_date : todayISO()
    const newDueDate = addDaysISO(baseDate, 7)

    db.prepare(`UPDATE borrowings SET due_date = ?, status = 'سارية', renewed = 1 WHERE borrowID = ?`).run(
        newDueDate,
        id
    )

    const updated = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg
             FROM borrowings br JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ?`
        )
        .get(id)

    return res.json({ borrow: formatReaderActiveBorrow(updated) })
})

router.patch('/my/borrowings/:id/return', requireAuth, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT * FROM borrowings WHERE borrowID = ? AND usersID = ? AND time_return_data IS NULL`
        )
        .get(id, req.user.usersID)

    if (!row) {
        return res.status(404).json({ error: 'سجل الاستعارة غير موجود' })
    }

    const returnDate = todayISO()
    db.prepare(`UPDATE borrowings SET time_return_data = ?, status = 'تم الإرجاع' WHERE borrowID = ?`).run(
        returnDate,
        id
    )
    db.prepare(
        `UPDATE books SET available_copies = MIN(quantity, available_copies + 1) WHERE booksID = ?`
    ).run(row.booksID)

    promoteNextReservationIfAny(row.booksID)

    const updatedRow = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg
             FROM borrowings br JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ?`
        )
        .get(id)
    const updatedBook = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(row.booksID)

    return res.json({
        historyItem: formatReaderHistoryBorrow(updatedRow),
        book: formatBookRow(updatedBook),
    })
})

// --- Admin Routes ---

router.get('/admin/borrowings', requireAuth, requireAdmin, (req, res) => {
    const activeRows = db
        .prepare(
            `SELECT br.*, u.users_name, b.title, b.category
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.time_return_data IS NULL
             ORDER BY br.borrowID DESC`
        )
        .all()

    const allRows = db
        .prepare(
            `SELECT br.*, u.users_name, b.title
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             ORDER BY br.borrowID DESC`
        )
        .all()

    const history = allRows.map((row) => ({
        id: row.borrowID,
        user: row.users_name,
        book: row.title,
        type: row.time_return_data ? 'إرجاع' : 'إعارة',
        date: formatArabicDate(row.time_return_data || row.time_rental_data),
    }))

    const usersOptions = db
        .prepare(`SELECT usersID AS id, users_name AS name FROM users ORDER BY users_name ASC`)
        .all()
    const booksOptions = db
        .prepare(`SELECT booksID AS id, title, available_copies AS available FROM books WHERE available_copies > 0 ORDER BY title ASC`)
        .all()

    return res.json({
        activeLoans: activeRows.map(formatAdminActiveLoan),
        history,
        usersOptions,
        booksOptions,
    })
})

router.post('/admin/borrowings', requireAuth, requireAdmin, (req, res) => {
    const userId = Number(req.body?.userId)
    const bookId = Number(req.body?.bookId)
    const borrowDate = String(req.body?.borrowDate || todayISO())
    const dueDate = String(req.body?.dueDate || addDaysISO(borrowDate, getLoanDurationDays()))

    const user = db.prepare(`SELECT * FROM users WHERE usersID = ?`).get(userId)
    const book = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)

    if (!user || !book) {
        return res.status(400).json({ error: 'يرجى اختيار مستخدم وكتاب صحيحين' })
    }
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة من هذا الكتاب حالياً' })
    }

    db.prepare(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`).run(bookId)

    const result = db
        .prepare(
            `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
             VALUES (?, ?, ?, ?, 'سارية', 0)`
        )
        .run(userId, bookId, borrowDate, dueDate)

    const row = db
        .prepare(
            `SELECT br.*, u.users_name, b.title, b.category
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ?`
        )
        .get(result.lastInsertRowid)

    return res.status(201).json({
        loan: formatAdminActiveLoan(row),
        historyItem: {
            id: row.borrowID,
            user: row.users_name,
            book: row.title,
            type: 'إعارة',
            date: formatArabicDate(borrowDate),
        },
    })
})

router.patch('/admin/borrowings/:id/return', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const returnDate = String(req.body?.returnDate || todayISO())

    const row = db
        .prepare(
            `SELECT br.*, u.users_name, b.title
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ? AND br.time_return_data IS NULL`
        )
        .get(id)

    if (!row) {
        return res.status(404).json({ error: 'الإعارة غير موجودة أو تم إرجاعها بالفعل' })
    }

    db.prepare(`UPDATE borrowings SET time_return_data = ?, status = 'تم الإرجاع' WHERE borrowID = ?`).run(
        returnDate,
        id
    )
    db.prepare(
        `UPDATE books SET available_copies = MIN(quantity, available_copies + 1) WHERE booksID = ?`
    ).run(row.booksID)

    promoteNextReservationIfAny(row.booksID)

    return res.json({
        historyItem: {
            id: row.borrowID,
            user: row.users_name,
            book: row.title,
            type: 'إرجاع',
            date: formatArabicDate(returnDate),
        },
    })
})

export default router
