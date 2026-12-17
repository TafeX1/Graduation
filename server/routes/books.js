import express from 'express'
import { db } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware.js'

const router = express.Router()

function getReaderStatus(available) {
    if (available <= 0) return 'قائمة الانتظار'
    if (available <= 3) return 'نسخ محدودة'
    return 'متاح'
}

export function formatBookRow(row) {
    return {
        id: row.booksID,
        title: row.title,
        author: row.author,
        category: row.category,
        language: row.language,
        pages: row.pages,
        year: row.year,
        description: row.description,
        total: row.quantity,
        available: row.available_copies,
        copies: row.available_copies,
        status: getReaderStatus(row.available_copies),
        isRentable: Boolean(row.is_rentable),
        coverBg: row.cover_bg,
        coverImage: row.cover_image || '',
        isNew: Boolean(row.is_new),
        isSuggested: Boolean(row.is_suggested),
    }
}

router.get('/', requireAuth, async (req, res) => {
    const books = (await db.all(`SELECT * FROM books ORDER BY booksID DESC`)).map(formatBookRow)
    const categories = await db.all(
        `SELECT c.categoryID AS id, c.name, c.description, c.updated_label AS updated,
                COUNT(b.booksID) AS count
         FROM categories c
         LEFT JOIN books b ON b.category = c.name
         GROUP BY c.categoryID
         ORDER BY c.categoryID ASC`
    )

    return res.json({ books, categories })
})

router.post('/', requireAuth, requireAdmin, async (req, res) => {
    const title = String(req.body?.title || '').trim()
    const author = String(req.body?.author || '').trim()
    const category = String(req.body?.category || '').trim() || 'الأدب'
    const language = String(req.body?.language || '').trim() || 'العربية'
    const pages = Math.max(1, Number(req.body?.pages) || 250)
    const year = String(req.body?.year || new Date().getFullYear())
    const description = String(req.body?.description || '').trim()
    const total = Math.max(1, Number(req.body?.total) || 1)
    const available = Math.min(total, Math.max(0, Number(req.body?.available ?? total)))
    const coverImage = String(req.body?.coverImage || '')

    if (!title || !author) {
        return res.status(400).json({ error: 'عنوان الكتاب واسم المؤلف مطلوبان' })
    }

    const result = await db.run(
        `INSERT INTO books (title, author, category, language, pages, year, description, quantity, available_copies, cover_image, is_new, is_suggested)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`,
        title,
        author,
        category,
        language,
        pages,
        year,
        description,
        total,
        available,
        coverImage
    )

    const created = await db.get(`SELECT * FROM books WHERE booksID = ?`, result.lastInsertRowid)
    return res.status(201).json({ book: formatBookRow(created) })
})

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const existing = await db.get(`SELECT * FROM books WHERE booksID = ?`, id)
    if (!existing) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }

    const title = String(req.body?.title ?? existing.title).trim()
    const author = String(req.body?.author ?? existing.author).trim()
    const category = String(req.body?.category ?? existing.category).trim()
    const description = String(req.body?.description ?? existing.description).trim()
    const total = Math.max(1, Number(req.body?.total ?? existing.quantity))
    const available = Math.min(total, Math.max(0, Number(req.body?.available ?? existing.available_copies)))
    const coverImage =
        req.body?.coverImage !== undefined ? String(req.body.coverImage || '') : existing.cover_image || ''

    await db.run(
        `UPDATE books
         SET title = ?, author = ?, category = ?, description = ?, quantity = ?, available_copies = ?, cover_image = ?
         WHERE booksID = ?`,
        title,
        author,
        category,
        description,
        total,
        available,
        coverImage,
        id
    )

    const updated = await db.get(`SELECT * FROM books WHERE booksID = ?`, id)
    return res.json({ book: formatBookRow(updated) })
})

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const result = await db.run(`DELETE FROM books WHERE booksID = ?`, id)
    if (result.changes === 0) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }
    return res.json({ deleted: true })
})

router.post('/categories', requireAuth, requireAdmin, async (req, res) => {
    const name = String(req.body?.name || '').trim()
    const description = String(req.body?.description || '').trim() || 'تصنيف جديد في المكتبة'

    if (!name) {
        return res.status(400).json({ error: 'اسم التصنيف مطلوب' })
    }

    const exists = await db.get(`SELECT categoryID FROM categories WHERE name = ?`, name)
    if (exists) {
        return res.status(409).json({ error: 'هذا التصنيف موجود بالفعل' })
    }

    const result = await db.run(
        `INSERT INTO categories (name, description, updated_label) VALUES (?, ?, 'الآن')`,
        name,
        description
    )

    return res.status(201).json({
        category: {
            id: result.lastInsertRowid,
            name,
            description,
            count: 0,
            updated: 'الآن',
        },
    })
})

router.put('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const existing = await db.get(`SELECT * FROM categories WHERE categoryID = ?`, id)
    if (!existing) {
        return res.status(404).json({ error: 'التصنيف غير موجود' })
    }

    const name = String(req.body?.name ?? existing.name).trim()
    const description = String(req.body?.description ?? existing.description).trim()

    if (!name) {
        return res.status(400).json({ error: 'اسم التصنيف مطلوب' })
    }

    if (name !== existing.name) {
        const duplicate = await db.get(
            `SELECT categoryID FROM categories WHERE name = ? AND categoryID != ?`,
            name,
            id
        )
        if (duplicate) {
            return res.status(409).json({ error: 'هذا التصنيف موجود بالفعل' })
        }
        await db.run(`UPDATE books SET category = ? WHERE category = ?`, name, existing.name)
    }

    await db.run(
        `UPDATE categories SET name = ?, description = ?, updated_label = 'الآن' WHERE categoryID = ?`,
        name,
        description,
        id
    )

    const countRow = await db.get(`SELECT COUNT(*) AS cnt FROM books WHERE category = ?`, name)
    return res.json({
        category: {
            id,
            name,
            description,
            count: Number(countRow?.cnt || 0),
            updated: 'الآن',
        },
    })
})

router.delete('/categories/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const existing = await db.get(`SELECT * FROM categories WHERE categoryID = ?`, id)
    if (!existing) {
        return res.status(404).json({ error: 'التصنيف غير موجود' })
    }

    const countRow = await db.get(`SELECT COUNT(*) AS cnt FROM books WHERE category = ?`, existing.name)
    if (Number(countRow?.cnt || 0) > 0) {
        return res.status(400).json({ error: 'لا يمكن حذف التصنيف لوجود كتب مرتبطة به' })
    }

    await db.run(`DELETE FROM categories WHERE categoryID = ?`, id)
    return res.json({ deleted: true })
})

export default router
