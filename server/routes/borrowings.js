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
    return Math.min(14, Math.max(1, Number(row?.setting_value) || 14))
}

export function hasUserOverdue(userId) {
    const row = db
        .prepare(
            `SELECT COUNT(*) AS cnt FROM borrowings
             WHERE usersID = ?
               AND time_return_data IS NULL
               AND status != 'قيد المراجعة'
               AND date(due_date) < date('now')`
        )
        .get(userId)
    return (row?.cnt || 0) > 0
}

function getOverdueDetails(dueDateISO) {
    const todayStart = new Date()
    todayStart.setHours(0, 0, 0, 0)
    const dueStart = new Date(dueDateISO)
    dueStart.setHours(0, 0, 0, 0)
    const diffDays = Math.round((dueStart.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24))
    const lateDays = diffDays < 0 ? Math.abs(diffDays) : 0
    return {
        diffDays,
        lateDays,
        isLate: lateDays > 0,
        fineAmount: lateDays * 5,
    }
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
    if (row.status === 'قيد المراجعة') {
        return {
            id: row.borrowID,
            bookId: row.booksID,
            title: row.title,
            author: row.author,
            coverBg: row.cover_bg,
            coverImage: row.cover_image || '',
            status: 'قيد المراجعة',
            statusLabel: 'بانتظار موافقة المسؤول',
            dueText: `تاريخ تقديم الطلب: ${formatArabicDate(row.time_rental_data)}`,
            progress: 0,
            progressLabel: 'بانتظار المراجعة',
            remainingLabel: 'قيد المراجعة',
            renewed: false,
            fineAmount: 0,
        }
    }

    const { diffDays, lateDays, isLate, fineAmount } = getOverdueDetails(row.due_date)
    const rental = new Date(row.time_rental_data)
    const due = new Date(row.due_date)
    const today = new Date()
    const totalMs = Math.max(1, due.getTime() - rental.getTime())
    const elapsedMs = Math.max(0, today.getTime() - rental.getTime())
    const pct = Math.min(100, Math.max(5, Math.round((elapsedMs / totalMs) * 100)))

    let status = 'سارية'
    let statusLabel = row.renewed ? 'سارية (تم التجديد)' : 'سارية'
    let dueText = `تاريخ الاستحقاق: ${formatArabicDate(row.due_date)} (متبقي ${Math.max(1, diffDays)} أيام)`
    let progress = pct
    let progressLabel = `${pct}% من المدة`
    let remainingLabel = `${Math.max(1, diffDays)} أيام متبقية`

    if (isLate) {
        status = 'متأخر'
        statusLabel = `متأخر عن الموعد • ${lateDays} أيام`
        dueText = `انتهى الموعد في ${formatArabicDate(row.due_date)} • غرامة مستحقة: ${fineAmount} ر.س`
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
        coverImage: row.cover_image || '',
        status,
        statusLabel,
        dueText,
        progress,
        progressLabel,
        remainingLabel,
        renewed: Boolean(row.renewed),
        fineAmount,
    }
}

function formatReaderHistoryBorrow(row) {
    const labelPrefix =
        row.status === 'مرفوض'
            ? 'تم رفض الطلب في'
            : row.status === 'ملغي'
                ? 'تم إلغاء الطلب في'
                : 'تم الإرجاع في'
    return {
        id: row.borrowID,
        bookId: row.booksID,
        title: row.title,
        author: row.author,
        coverBg: row.cover_bg,
        coverImage: row.cover_image || '',
        status: row.status,
        returnedDate: `${labelPrefix} ${formatArabicDate(row.time_return_data)}`,
    }
}

function formatAdminActiveLoan(row) {
    const parts = (row.users_name || '').trim().split(' ')
    const initials = `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}` || 'م'
    const { isLate, lateDays, fineAmount } = getOverdueDetails(row.due_date)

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
        lateDays,
        fineAmount,
        renewed: Boolean(row.renewed),
    }
}

// --- Reader Routes ---

router.get('/my/borrowings', requireAuth, (req, res) => {
    const rows = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg, b.cover_image
             FROM borrowings br
             JOIN books b ON b.booksID = br.booksID
             WHERE br.usersID = ?
             ORDER BY br.borrowID DESC`
        )
        .all(req.user.usersID)

    const active = rows.filter((r) => !r.time_return_data).map(formatReaderActiveBorrow)
    const history = rows.filter((r) => Boolean(r.time_return_data)).map(formatReaderHistoryBorrow)
    const hasOverdue = hasUserOverdue(req.user.usersID)

    return res.json({ active, history, hasOverdue })
})

router.post('/my/borrowings', requireAuth, (req, res) => {
    if (hasUserOverdue(req.user.usersID)) {
        return res.status(403).json({
            error: 'عضويتك موقوفة مؤقتاً لوجود كتاب متأخر — يرجى مراجعة مسؤول المكتبة لتسوية الغرامة أولاً',
        })
    }

    const bookId = Number(req.body?.bookId)
    const book = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)

    if (!book) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة حالياً، يمكنك الحجز في قائمة الانتظار' })
    }

    const existing = db
        .prepare(
            `SELECT borrowID, status FROM borrowings
             WHERE usersID = ? AND booksID = ? AND time_return_data IS NULL`
        )
        .get(req.user.usersID, bookId)

    if (existing) {
        return res.status(409).json({
            error:
                existing.status === 'قيد المراجعة'
                    ? 'لديك طلب استعارة قيد المراجعة لهذا الكتاب بالفعل'
                    : 'هذا الكتاب مستعار لديك بالفعل حالياً',
        })
    }

    const duration = getLoanDurationDays()
    const requestDate = todayISO()
    const expectedDue = addDaysISO(requestDate, duration)

    // تقديم طلب الاستعارة (بانتظار موافقة مسؤول المكتبة) — لا يتم خصم النسخة إلا عند الموافقة
    const result = db
        .prepare(
            `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
             VALUES (?, ?, ?, ?, 'قيد المراجعة', 0)`
        )
        .run(req.user.usersID, bookId, requestDate, expectedDue)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (NULL, 'admin', ?, 'borrowing', 0)`
    ).run(`طلب استعارة جديد من ${req.user.users_name} لكتاب "${book.title}"`)

    const createdRow = db
        .prepare(
            `SELECT br.*, b.title, b.author, b.cover_bg, b.cover_image
             FROM borrowings br JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ?`
        )
        .get(result.lastInsertRowid)

    return res.status(201).json({
        borrow: formatReaderActiveBorrow(createdRow),
        book: formatBookRow(book),
        message: 'تم إرسال طلب الاستعارة إلى مسؤول المكتبة للمراجعة والموافقة',
    })
})

router.delete('/my/borrowings/:id', requireAuth, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT * FROM borrowings WHERE borrowID = ? AND usersID = ? AND status = 'قيد المراجعة'`
        )
        .get(id, req.user.usersID)

    if (!row) {
        return res.status(404).json({ error: 'لا يمكن إلغاء هذا الطلب' })
    }

    db.prepare(`UPDATE borrowings SET status = 'ملغي', time_return_data = ? WHERE borrowID = ?`).run(
        todayISO(),
        id
    )

    return res.json({ cancelled: true })
})

router.patch('/my/borrowings/:id/renew', requireAuth, (_req, res) => {
    return res.status(403).json({
        error: 'تجديد الاستعارة غير متاح للطلاب إلكترونياً، يرجى مراجعة مسؤول المكتبة لتجديد المدة',
    })
})

router.patch('/my/borrowings/:id/return', requireAuth, (_req, res) => {
    return res.status(403).json({
        error: 'إرجاع الكتب وتسوية الغرامات يتم فقط عبر مسؤول المكتبة',
    })
})

// --- Admin Routes ---

router.get('/admin/borrowings', requireAuth, requireAdmin, (_req, res) => {
    const pendingRows = db
        .prepare(
            `SELECT br.*, u.users_name, b.title, b.category, b.available_copies
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.time_return_data IS NULL AND br.status = 'قيد المراجعة'
             ORDER BY br.borrowID DESC`
        )
        .all()

    const activeRows = db
        .prepare(
            `SELECT br.*, u.users_name, b.title, b.category
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.time_return_data IS NULL AND br.status != 'قيد المراجعة'
             ORDER BY br.borrowID DESC`
        )
        .all()

    const allRows = db
        .prepare(
            `SELECT br.*, u.users_name, b.title
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.status != 'قيد المراجعة'
             ORDER BY br.borrowID DESC`
        )
        .all()

    const pendingRequests = pendingRows.map((row) => {
        const parts = (row.users_name || '').trim().split(' ')
        const initials = `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}` || 'م'
        return {
            id: row.borrowID,
            initials,
            user: row.users_name,
            memberId: String(1000 + row.usersID),
            book: row.title,
            category: row.category,
            availableCopies: row.available_copies,
            requestDate: formatArabicDate(row.time_rental_data),
            hasOverdue: hasUserOverdue(row.usersID),
        }
    })

    const history = allRows.map((row) => ({
        id: row.borrowID,
        user: row.users_name,
        book: row.title,
        type:
            row.status === 'مرفوض'
                ? 'مرفوض'
                : row.status === 'ملغي'
                    ? 'ملغي'
                    : row.time_return_data
                        ? 'إرجاع'
                        : 'إعارة',
        date: formatArabicDate(row.time_return_data || row.time_rental_data),
    }))

    const usersOptions = db
        .prepare(`SELECT usersID AS id, users_name AS name FROM users WHERE role = 'user' ORDER BY users_name ASC`)
        .all()
    const booksOptions = db
        .prepare(`SELECT booksID AS id, title, available_copies AS available FROM books WHERE available_copies > 0 ORDER BY title ASC`)
        .all()

    return res.json({
        pendingRequests,
        activeLoans: activeRows.map(formatAdminActiveLoan),
        history,
        usersOptions,
        booksOptions,
    })
})

router.patch('/admin/borrowings/:id/approve', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT br.*, u.users_name, b.title, b.available_copies
             FROM borrowings br
             JOIN users u ON u.usersID = br.usersID
             JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ? AND br.status = 'قيد المراجعة'`
        )
        .get(id)

    if (!row) {
        return res.status(404).json({ error: 'طلب الاستعارة غير موجود' })
    }
    if (hasUserOverdue(row.usersID)) {
        return res.status(400).json({ error: 'لا يمكن الموافقة: المستخدم لديه كتاب متأخر لم يتم تسوية غرامته' })
    }
    if (row.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة من هذا الكتاب حالياً' })
    }

    const duration = getLoanDurationDays()
    const borrowDate = todayISO()
    const dueDate = addDaysISO(borrowDate, duration)

    db.prepare(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`).run(row.booksID)
    db.prepare(
        `UPDATE borrowings SET time_rental_data = ?, due_date = ?, status = 'سارية' WHERE borrowID = ?`
    ).run(borrowDate, dueDate, id)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`
    ).run(row.usersID, `تمت الموافقة على طلب استعارة كتاب "${row.title}" لمدة ${duration} يوماً`)

    return res.json({ approved: true })
})

router.patch('/admin/borrowings/:id/reject', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT br.*, b.title FROM borrowings br
             JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ? AND br.status = 'قيد المراجعة'`
        )
        .get(id)

    if (!row) {
        return res.status(404).json({ error: 'طلب الاستعارة غير موجود' })
    }

    db.prepare(`UPDATE borrowings SET status = 'مرفوض', time_return_data = ? WHERE borrowID = ?`).run(
        todayISO(),
        id
    )

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`
    ).run(row.usersID, `تم رفض طلب استعارة كتاب "${row.title}"`)

    return res.json({ rejected: true })
})

router.patch('/admin/borrowings/:id/renew', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const row = db
        .prepare(
            `SELECT br.*, b.title FROM borrowings br
             JOIN books b ON b.booksID = br.booksID
             WHERE br.borrowID = ? AND br.time_return_data IS NULL AND br.status != 'قيد المراجعة'`
        )
        .get(id)

    if (!row) {
        return res.status(404).json({ error: 'الإعارة غير موجودة' })
    }

    const duration = getLoanDurationDays()
    const baseDate = new Date(row.due_date) > new Date() ? row.due_date : todayISO()
    const newDueDate = addDaysISO(baseDate, Math.min(7, duration))

    db.prepare(`UPDATE borrowings SET due_date = ?, status = 'سارية', renewed = 1 WHERE borrowID = ?`).run(
        newDueDate,
        id
    )

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`
    ).run(row.usersID, `قام مسؤول المكتبة بتجديد إعارة كتاب "${row.title}" حتى ${formatArabicDate(newDueDate)}`)

    return res.json({ renewed: true, newDueDate })
})

router.post('/admin/borrowings', requireAuth, requireAdmin, (req, res) => {
    const userId = Number(req.body?.userId)
    const bookId = Number(req.body?.bookId)
    const duration = getLoanDurationDays()
    const borrowDate = String(req.body?.borrowDate || todayISO())
    const dueDate = String(req.body?.dueDate || addDaysISO(borrowDate, duration))

    const user = db.prepare(`SELECT * FROM users WHERE usersID = ?`).get(userId)
    const book = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(bookId)

    if (!user || !book) {
        return res.status(400).json({ error: 'يرجى اختيار مستخدم وكتاب صحيحين' })
    }
    if (dueDate < borrowDate) {
        return res.status(400).json({ error: 'تاريخ الإرجاع المتوقع يجب أن يكون بعد تاريخ الإعارة' })
    }
    if (hasUserOverdue(userId)) {
        return res.status(400).json({ error: 'هذا المستخدم لديه كتب متأخرة يجب تسوية غرامتها أولاً' })
    }
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة من هذا الكتاب حالياً' })
    }

    const existingBorrow = db
        .prepare(
            `SELECT borrowID FROM borrowings
             WHERE usersID = ? AND booksID = ? AND time_return_data IS NULL`
        )
        .get(userId, bookId)
    if (existingBorrow) {
        return res.status(409).json({ error: 'هذا الكتاب مستعار أو قيد المراجعة لهذا المستخدم بالفعل' })
    }

    db.prepare(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`).run(bookId)

    const result = db
        .prepare(
            `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
             VALUES (?, ?, ?, ?, 'سارية', 0)`
        )
        .run(userId, bookId, borrowDate, dueDate)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`
    ).run(userId, `تم تسجيل إعارة كتاب "${book.title}" لحسابك حتى ${formatArabicDate(dueDate)}`)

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
             WHERE br.borrowID = ? AND br.time_return_data IS NULL AND br.status != 'قيد المراجعة'`
        )
        .get(id)

    if (!row) {
        return res.status(404).json({ error: 'الإعارة غير موجودة أو تم إرجاعها بالفعل' })
    }

    const { isLate, fineAmount } = getOverdueDetails(row.due_date)

    db.prepare(`UPDATE borrowings SET time_return_data = ?, status = 'تم الإرجاع' WHERE borrowID = ?`).run(
        returnDate,
        id
    )
    db.prepare(
        `UPDATE books SET available_copies = MIN(quantity, available_copies + 1) WHERE booksID = ?`
    ).run(row.booksID)

    if (isLate) {
        db.prepare(
            `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
             VALUES (?, 'user', ?, 'borrows', 0)`
        ).run(row.usersID, `تمت تسوية غرامة (${fineAmount} ر.س) وإرجاع كتاب "${row.title}" بنجاح`)
    }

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
