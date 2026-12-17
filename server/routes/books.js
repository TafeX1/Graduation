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

router.get('/', requireAuth, (req, res) => {
    const books = db.prepare(`SELECT * FROM books ORDER BY booksID DESC`).all().map(formatBookRow)
    const categories = db
        .prepare(
            `SELECT c.categoryID AS id, c.name, c.description, c.updated_label AS updated,
                    COUNT(b.booksID) AS count
             FROM categories c
             LEFT JOIN books b ON b.category = c.name
             GROUP BY c.categoryID
             ORDER BY c.categoryID ASC`
        )
        .all()

    return res.json({ books, categories })
})

router.post('/', requireAuth, requireAdmin, (req, res) => {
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

    const result = db
        .prepare(
            `INSERT INTO books (title, author, category, language, pages, year, description, quantity, available_copies, cover_image, is_new, is_suggested)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)`
        )
        .run(title, author, category, language, pages, year, description, total, available, coverImage)

    const created = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(result.lastInsertRowid)
    return res.status(201).json({ book: formatBookRow(created) })
})

router.put('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const existing = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(id)
    if (!existing) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }

    const title = String(req.body?.title ?? existing.title).trim()
    const author = String(req.body?.author ?? existing.author).trim()
    const category = String(req.body?.category ?? existing.category).trim()
    const description = String(req.body?.description ?? existing.description).trim()
    const total = Math.max(1, Number(req.body?.total ?? existing.quantity))
    const available = Math.min(total, Math.max(0, Number(req.body?.available ?? existing.available_copies)))
    const coverImage = req.body?.coverImage !== undefined ? String(req.body.coverImage || '') : existing.cover_image || ''

    db.prepare(
        `UPDATE books
         SET title = ?, author = ?, category = ?, description = ?, quantity = ?, available_copies = ?, cover_image = ?
         WHERE booksID = ?`
    ).run(title, author, category, description, total, available, coverImage, id)

    const updated = db.prepare(`SELECT * FROM books WHERE booksID = ?`).get(id)
    return res.json({ book: formatBookRow(updated) })
})

router.delete('/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const result = db.prepare(`DELETE FROM books WHERE booksID = ?`).run(id)
    if (result.changes === 0) {
        return res.status(404).json({ error: 'الكتاب غير موجود' })
    }
    return res.json({ deleted: true })
})

router.post('/categories', requireAuth, requireAdmin, (req, res) => {
    const name = String(req.body?.name || '').trim()
    const description = String(req.body?.description || '').trim() || 'تصنيف جديد في المكتبة'

    if (!name) {
        return res.status(400).json({ error: 'اسم التصنيف مطلوب' })
    }

    const exists = db.prepare(`SELECT categoryID FROM categories WHERE name = ?`).get(name)
    if (exists) {
        return res.status(409).json({ error: 'هذا التصنيف موجود بالفعل' })
    }

    const result = db
        .prepare(`INSERT INTO categories (name, description, updated_label) VALUES (?, ?, 'الآن')`)
        .run(name, description)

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

router.put('/categories/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const existing = db.prepare(`SELECT * FROM categories WHERE categoryID = ?`).get(id)
    if (!existing) {
        return res.status(404).json({ error: 'التصنيف غير موجود' })
    }

    const name = String(req.body?.name ?? existing.name).trim()
    const description = String(req.body?.description ?? existing.description).trim()

    if (!name) {
        return res.status(400).json({ error: 'اسم التصنيف مطلوب' })
    }

    if (name !== existing.name) {
        const duplicate = db
            .prepare(`SELECT categoryID FROM categories WHERE name = ? AND categoryID != ?`)
            .get(name, id)
        if (duplicate) {
            return res.status(409).json({ error: 'هذا التصنيف موجود بالفعل' })
        }
        db.prepare(`UPDATE books SET category = ? WHERE category = ?`).run(name, existing.name)
    }

    db.prepare(`UPDATE categories SET name = ?, description = ?, updated_label = 'الآن' WHERE categoryID = ?`).run(
        name,
        description,
        id
    )

    const count = db.prepare(`SELECT COUNT(*) AS cnt FROM books WHERE category = ?`).get(name).cnt
    return res.json({
        category: {
            id,
            name,
            description,
            count,
            updated: 'الآن',
        },
    })
})

router.delete('/categories/:id', requireAuth, requireAdmin, (req, res) => {
    const id = Number(req.params.id)
    const existing = db.prepare(`SELECT * FROM categories WHERE categoryID = ?`).get(id)
    if (!existing) {
        return res.status(404).json({ error: 'التصنيف غير موجود' })
    }

    const count = db.prepare(`SELECT COUNT(*) AS cnt FROM books WHERE category = ?`).get(existing.name).cnt
    if (count > 0) {
        return res.status(400).json({ error: 'لا يمكن حذف التصنيف لوجود كتب مرتبطة به' })
    }

    db.prepare(`DELETE FROM categories WHERE categoryID = ?`).run(id)
    return res.json({ deleted: true })
})

export default router
