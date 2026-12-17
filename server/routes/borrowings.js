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

async function getLoanDurationDays() {
    const row = await db.get(`SELECT setting_value FROM library_settings WHERE setting_key = 'loan_duration'`)
    return Math.min(14, Math.max(1, Number(row?.setting_value) || 14))
}

export async function hasUserOverdue(userId) {
    const row = await db.get(
        `SELECT COUNT(*) AS cnt FROM borrowings
         WHERE usersID = ?
           AND time_return_data IS NULL
           AND status != 'قيد المراجعة'
           AND date(due_date) < date('now')`,
        userId
    )
    return Number(row?.cnt || 0) > 0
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

async function promoteNextReservationIfAny(bookId) {
    const book = await db.get(`SELECT * FROM books WHERE booksID = ?`, bookId)
    if (!book || book.available_copies <= 0) return

    const waiting = await db.get(
        `SELECT * FROM reservations WHERE booksID = ? AND status = 'waiting' ORDER BY reservationID ASC LIMIT 1`,
        bookId
    )

    if (!waiting) return

    await db.run(
        `UPDATE reservations
         SET status = 'ready', note = 'أصبح الكتاب متاحاً! نسختك محجوزة في مكتب الإعارة لمدة 48 ساعة.'
         WHERE reservationID = ?`,
        waiting.reservationID
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'reservations', 0)`,
        waiting.usersID,
        `كتاب "${book.title}" أصبح جاهزاً للاستلام`
    )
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
        memberId: String(1000 + Number(row.usersID)),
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

router.get('/my/borrowings', requireAuth, async (req, res) => {
    const rows = await db.all(
        `SELECT br.*, b.title, b.author, b.cover_bg, b.cover_image
         FROM borrowings br
         JOIN books b ON b.booksID = br.booksID
         WHERE br.usersID = ?
         ORDER BY br.borrowID DESC`,
        req.user.usersID
    )

    const active = rows.filter((r) => !r.time_return_data).map(formatReaderActiveBorrow)
    const history = rows.filter((r) => Boolean(r.time_return_data)).map(formatReaderHistoryBorrow)
    const hasOverdue = await hasUserOverdue(req.user.usersID)

    return res.json({ active, history, hasOverdue })
})

router.post('/my/borrowings', requireAuth, async (req, res) => {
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
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة حالياً، يمكنك الحجز في قائمة الانتظار' })
    }

    const existing = await db.get(
        `SELECT borrowID, status FROM borrowings
         WHERE usersID = ? AND booksID = ? AND time_return_data IS NULL`,
        req.user.usersID,
        bookId
    )

    if (existing) {
        return res.status(409).json({
            error:
                existing.status === 'قيد المراجعة'
                    ? 'لديك طلب استعارة قيد المراجعة لهذا الكتاب بالفعل'
                    : 'هذا الكتاب مستعار لديك بالفعل حالياً',
        })
    }

    const duration = await getLoanDurationDays()
    const requestDate = todayISO()
    const expectedDue = addDaysISO(requestDate, duration)

    const result = await db.run(
        `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
         VALUES (?, ?, ?, ?, 'قيد المراجعة', 0)`,
        req.user.usersID,
        bookId,
        requestDate,
        expectedDue
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (NULL, 'admin', ?, 'borrowing', 0)`,
        `طلب استعارة جديد من ${req.user.users_name} لكتاب "${book.title}"`
    )

    const createdRow = await db.get(
        `SELECT br.*, b.title, b.author, b.cover_bg, b.cover_image
         FROM borrowings br JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ?`,
        result.lastInsertRowid
    )

    return res.status(201).json({
        borrow: formatReaderActiveBorrow(createdRow),
        book: formatBookRow(book),
        message: 'تم إرسال طلب الاستعارة إلى مسؤول المكتبة للمراجعة والموافقة',
    })
})

router.delete('/my/borrowings/:id', requireAuth, async (req, res) => {
    const id = Number(req.params.id)
    const row = await db.get(
        `SELECT * FROM borrowings WHERE borrowID = ? AND usersID = ? AND status = 'قيد المراجعة'`,
        id,
        req.user.usersID
    )

    if (!row) {
        return res.status(404).json({ error: 'لا يمكن إلغاء هذا الطلب' })
    }

    await db.run(
        `UPDATE borrowings SET status = 'ملغي', time_return_data = ? WHERE borrowID = ?`,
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

router.get('/admin/borrowings', requireAuth, requireAdmin, async (_req, res) => {
    const pendingRows = await db.all(
        `SELECT br.*, u.users_name, b.title, b.category, b.available_copies
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.time_return_data IS NULL AND br.status = 'قيد المراجعة'
         ORDER BY br.borrowID DESC`
    )

    const activeRows = await db.all(
        `SELECT br.*, u.users_name, b.title, b.category
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.time_return_data IS NULL AND br.status != 'قيد المراجعة'
         ORDER BY br.borrowID DESC`
    )

    const allRows = await db.all(
        `SELECT br.*, u.users_name, b.title
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.status != 'قيد المراجعة'
         ORDER BY br.borrowID DESC`
    )

    const pendingRequests = []
    for (const row of pendingRows) {
        const parts = (row.users_name || '').trim().split(' ')
        const initials = `${parts[0]?.[0] || ''}${parts[1]?.[0] || ''}` || 'م'
        pendingRequests.push({
            id: row.borrowID,
            initials,
            user: row.users_name,
            memberId: String(1000 + Number(row.usersID)),
            book: row.title,
            category: row.category,
            availableCopies: row.available_copies,
            requestDate: formatArabicDate(row.time_rental_data),
            hasOverdue: await hasUserOverdue(row.usersID),
        })
    }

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

    const usersOptions = await db.all(
        `SELECT usersID AS id, users_name AS name FROM users WHERE role = 'user' ORDER BY users_name ASC`
    )
    const booksOptions = await db.all(
        `SELECT booksID AS id, title, available_copies AS available FROM books WHERE available_copies > 0 ORDER BY title ASC`
    )

    return res.json({
        pendingRequests,
        activeLoans: activeRows.map(formatAdminActiveLoan),
        history,
        usersOptions,
        booksOptions,
    })
})

router.patch('/admin/borrowings/:id/approve', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const row = await db.get(
        `SELECT br.*, u.users_name, b.title, b.available_copies
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ? AND br.status = 'قيد المراجعة'`,
        id
    )

    if (!row) {
        return res.status(404).json({ error: 'طلب الاستعارة غير موجود' })
    }
    if (await hasUserOverdue(row.usersID)) {
        return res.status(400).json({ error: 'لا يمكن الموافقة: المستخدم لديه كتاب متأخر لم يتم تسوية غرامته' })
    }
    if (row.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة من هذا الكتاب حالياً' })
    }

    const duration = await getLoanDurationDays()
    const borrowDate = todayISO()
    const dueDate = addDaysISO(borrowDate, duration)

    await db.run(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`, row.booksID)
    await db.run(
        `UPDATE borrowings SET time_rental_data = ?, due_date = ?, status = 'سارية' WHERE borrowID = ?`,
        borrowDate,
        dueDate,
        id
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`,
        row.usersID,
        `تمت الموافقة على طلب استعارة كتاب "${row.title}" لمدة ${duration} يوماً`
    )

    return res.json({ approved: true })
})

router.patch('/admin/borrowings/:id/reject', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const row = await db.get(
        `SELECT br.*, b.title FROM borrowings br
         JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ? AND br.status = 'قيد المراجعة'`,
        id
    )

    if (!row) {
        return res.status(404).json({ error: 'طلب الاستعارة غير موجود' })
    }

    await db.run(
        `UPDATE borrowings SET status = 'مرفوض', time_return_data = ? WHERE borrowID = ?`,
        todayISO(),
        id
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`,
        row.usersID,
        `تم رفض طلب استعارة كتاب "${row.title}"`
    )

    return res.json({ rejected: true })
})

router.patch('/admin/borrowings/:id/renew', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const row = await db.get(
        `SELECT br.*, b.title FROM borrowings br
         JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ? AND br.time_return_data IS NULL AND br.status != 'قيد المراجعة'`,
        id
    )

    if (!row) {
        return res.status(404).json({ error: 'الإعارة غير موجودة' })
    }

    const duration = await getLoanDurationDays()
    const baseDate = new Date(row.due_date) > new Date() ? row.due_date : todayISO()
    const newDueDate = addDaysISO(baseDate, Math.min(7, duration))

    await db.run(
        `UPDATE borrowings SET due_date = ?, status = 'سارية', renewed = 1 WHERE borrowID = ?`,
        newDueDate,
        id
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`,
        row.usersID,
        `قام مسؤول المكتبة بتجديد إعارة كتاب "${row.title}" حتى ${formatArabicDate(newDueDate)}`
    )

    return res.json({ renewed: true, newDueDate })
})

router.post('/admin/borrowings', requireAuth, requireAdmin, async (req, res) => {
    const userId = Number(req.body?.userId)
    const bookId = Number(req.body?.bookId)
    const duration = await getLoanDurationDays()
    const borrowDate = String(req.body?.borrowDate || todayISO())
    const dueDate = String(req.body?.dueDate || addDaysISO(borrowDate, duration))

    const user = await db.get(`SELECT * FROM users WHERE usersID = ?`, userId)
    const book = await db.get(`SELECT * FROM books WHERE booksID = ?`, bookId)

    if (!user || !book) {
        return res.status(400).json({ error: 'يرجى اختيار مستخدم وكتاب صحيحين' })
    }
    if (dueDate < borrowDate) {
        return res.status(400).json({ error: 'تاريخ الإرجاع المتوقع يجب أن يكون بعد تاريخ الإعارة' })
    }
    if (await hasUserOverdue(userId)) {
        return res.status(400).json({ error: 'هذا المستخدم لديه كتب متأخرة يجب تسوية غرامتها أولاً' })
    }
    if (book.available_copies <= 0) {
        return res.status(400).json({ error: 'لا توجد نسخ متاحة من هذا الكتاب حالياً' })
    }

    const existingBorrow = await db.get(
        `SELECT borrowID FROM borrowings
         WHERE usersID = ? AND booksID = ? AND time_return_data IS NULL`,
        userId,
        bookId
    )
    if (existingBorrow) {
        return res.status(409).json({ error: 'هذا الكتاب مستعار أو قيد المراجعة لهذا المستخدم بالفعل' })
    }

    await db.run(`UPDATE books SET available_copies = available_copies - 1 WHERE booksID = ?`, bookId)

    const result = await db.run(
        `INSERT INTO borrowings (usersID, booksID, time_rental_data, due_date, status, renewed)
         VALUES (?, ?, ?, ?, 'سارية', 0)`,
        userId,
        bookId,
        borrowDate,
        dueDate
    )

    await db.run(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'borrows', 0)`,
        userId,
        `تم تسجيل إعارة كتاب "${book.title}" لحسابك حتى ${formatArabicDate(dueDate)}`
    )

    const row = await db.get(
        `SELECT br.*, u.users_name, b.title, b.category
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ?`,
        result.lastInsertRowid
    )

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

router.patch('/admin/borrowings/:id/return', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const returnDate = String(req.body?.returnDate || todayISO())

    const row = await db.get(
        `SELECT br.*, u.users_name, b.title
         FROM borrowings br
         JOIN users u ON u.usersID = br.usersID
         JOIN books b ON b.booksID = br.booksID
         WHERE br.borrowID = ? AND br.time_return_data IS NULL AND br.status != 'قيد المراجعة'`,
        id
    )

    if (!row) {
        return res.status(404).json({ error: 'الإعارة غير موجودة أو تم إرجاعها بالفعل' })
    }

    const { isLate, fineAmount } = getOverdueDetails(row.due_date)

    await db.run(
        `UPDATE borrowings SET time_return_data = ?, status = 'تم الإرجاع' WHERE borrowID = ?`,
        returnDate,
        id
    )
    await db.run(
        `UPDATE books SET available_copies = MIN(quantity, available_copies + 1) WHERE booksID = ?`,
        row.booksID
    )

    if (isLate) {
        await db.run(
            `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
             VALUES (?, 'user', ?, 'borrows', 0)`,
            row.usersID,
            `تمت تسوية غرامة (${fineAmount} ر.س) وإرجاع كتاب "${row.title}" بنجاح`
        )
    }

    await promoteNextReservationIfAny(row.booksID)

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
