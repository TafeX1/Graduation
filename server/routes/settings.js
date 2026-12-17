import express from 'express'
import { db } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware.js'

const router = express.Router()

function formatArabicDate(isoDate) {
    const d = isoDate ? new Date(isoDate) : new Date()
    if (Number.isNaN(d.getTime())) return isoDate || ''
    return new Intl.DateTimeFormat('ar-EG', {
        day: '2-digit',
        month: 'long',
    }).format(d)
}

router.get('/dashboard', requireAuth, requireAdmin, (req, res) => {
    const totalBooks = db.prepare(`SELECT COALESCE(SUM(quantity), 0) AS total FROM books`).get().total
    const uniqueTitles = db.prepare(`SELECT COUNT(*) AS cnt FROM books`).get().cnt
    const totalUsers = db.prepare(`SELECT COUNT(*) AS cnt FROM users`).get().cnt
    const activeLoans = db
        .prepare(
            `SELECT COUNT(*) AS cnt FROM borrowings
             WHERE time_return_data IS NULL AND status != 'قيد المراجعة'`
        )
        .get().cnt
    const overdueLoans = db
        .prepare(
            `SELECT COUNT(*) AS cnt FROM borrowings
             WHERE time_return_data IS NULL AND status != 'قيد المراجعة' AND date(due_date) < date('now')`
        )
        .get().cnt
    const pendingRequests = db
        .prepare(
            `SELECT COUNT(*) AS cnt FROM borrowings
             WHERE time_return_data IS NULL AND status = 'قيد المراجعة'`
        )
        .get().cnt

    const recentRows = db
        .prepare(
            `SELECT br.borrowID AS id, u.users_name AS user, b.title AS book,
                    br.time_rental_data, br.time_return_data, br.status
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.status != 'قيد المراجعة'
             ORDER BY br.borrowID DESC
             LIMIT 5`
        )
        .all()

    const recentOperations = recentRows.map((r) => ({
        id: r.id,
        type: r.status === 'مرفوض' ? 'مرفوض' : r.time_return_data ? 'إرجاع' : 'إعارة',
        user: r.user,
        book: r.book,
        time: formatArabicDate(r.time_return_data || r.time_rental_data),
    }))

    return res.json({
        stats: {
            totalBooks,
            uniqueTitles,
            totalUsers,
            activeLoans,
            overdueLoans,
            pendingRequests,
        },
        recentOperations,
    })
})

router.get('/settings', requireAuth, requireAdmin, (req, res) => {
    const rows = db.prepare(`SELECT * FROM library_settings`).all()
    const map = Object.fromEntries(rows.map((r) => [r.setting_key, r.setting_value]))

    return res.json({
        profile: {
            name: req.user.users_name,
            email: req.user.email,
            phone: req.user.phone || '',
        },
        library: {
            libraryName: map.library_name || 'المكتبة الأكاديمية المركزية',
            loanDuration: map.loan_duration || '14',
        },
    })
})

router.put('/profile', requireAuth, requireAdmin, (req, res) => {
    const name = String(req.body?.name || req.user.users_name).trim()
    const email = String(req.body?.email || req.user.email).trim().toLowerCase()
    const phone = String(req.body?.phone ?? req.user.phone).trim()

    if (!name || !email) {
        return res.status(400).json({ error: 'الاسم والبريد الإلكتروني مطلوبان' })
    }

    const emailConflict = db
        .prepare(`SELECT usersID FROM users WHERE LOWER(email) = LOWER(?) AND usersID != ?`)
        .get(email, req.user.usersID)
    if (emailConflict) {
        return res.status(409).json({ error: 'البريد الإلكتروني مستخدم في حساب آخر بالفعل' })
    }

    const parts = name.split(' ')
    const firstName = parts[0] || name
    const lastName = parts.slice(1).join(' ') || firstName

    db.prepare(
        `UPDATE users SET users_name = ?, first_name = ?, last_name = ?, email = ?, phone = ? WHERE usersID = ?`
    ).run(name, firstName, lastName, email, phone, req.user.usersID)

    return res.json({
        profile: { name, email, phone },
    })
})

router.put('/settings', requireAuth, requireAdmin, (req, res) => {
    const libraryName = String(req.body?.libraryName || '').trim()
    const loanDuration = String(Math.max(1, Math.min(14, Number(req.body?.loanDuration) || 14)))

    if (!libraryName) {
        return res.status(400).json({ error: 'اسم المكتبة مطلوب' })
    }

    const upsert = db.prepare(
        `INSERT INTO library_settings (setting_key, setting_value)
         VALUES (?, ?)
         ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value`
    )
    upsert.run('library_name', libraryName)
    upsert.run('loan_duration', loanDuration)

    return res.json({
        library: { libraryName, loanDuration },
    })
})

export default router
