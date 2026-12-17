import express from 'express'
import { db } from '../db.js'
import { requireAdmin, requireAuth } from '../middleware.js'

const router = express.Router()

function getInitials(firstName, lastName) {
    const first = (firstName || '').trim()[0] || ''
    const last = (lastName || '').trim()[0] || ''
    return `${first}${last}` || 'م'
}

function formatAdminUser(row, index) {
    return {
        id: row.usersID,
        initials: getInitials(row.first_name, row.last_name),
        firstName: row.first_name,
        lastName: row.last_name,
        fullName: row.users_name,
        email: row.email,
        phone: row.phone || 'غير مسجل',
        age: String(row.age || 20),
        regDate: row.reg_date,
        role: row.role,
        highlight: index % 2 === 0,
    }
}

router.get('/', requireAuth, requireAdmin, async (req, res) => {
    const rows = await db.all(`SELECT * FROM users ORDER BY usersID DESC`)
    return res.json({
        users: rows.map((r, i) => formatAdminUser(r, i)),
    })
})

router.put('/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    const existing = await db.get(`SELECT * FROM users WHERE usersID = ?`, id)
    if (!existing) {
        return res.status(404).json({ error: 'المستخدم غير موجود' })
    }

    const firstName = String(req.body?.firstName ?? existing.first_name).trim()
    const lastName = String(req.body?.lastName ?? existing.last_name).trim()
    const fullName = `${firstName} ${lastName}`.trim()
    const email = String(req.body?.email ?? existing.email).trim().toLowerCase()
    const phone = String(req.body?.phone ?? existing.phone).trim()
    const age = Number(req.body?.age ?? existing.age) || existing.age

    if (!firstName || !lastName || !email) {
        return res.status(400).json({ error: 'الاسم والبريد الإلكتروني مطلوبان' })
    }

    const emailConflict = await db.get(
        `SELECT usersID FROM users WHERE LOWER(email) = LOWER(?) AND usersID != ?`,
        email,
        id
    )
    if (emailConflict) {
        return res.status(409).json({ error: 'البريد الإلكتروني مستخدم في حساب آخر بالفعل' })
    }

    await db.run(
        `UPDATE users
         SET first_name = ?, last_name = ?, users_name = ?, email = ?, phone = ?, age = ?
         WHERE usersID = ?`,
        firstName,
        lastName,
        fullName,
        email,
        phone,
        age,
        id
    )

    const updated = await db.get(`SELECT * FROM users WHERE usersID = ?`, id)
    return res.json({ user: formatAdminUser(updated, 0) })
})

router.patch('/:id/role', requireAuth, requireAdmin, (_req, res) => {
    return res.status(403).json({ error: 'النظام يدعم مسؤولاً رئيسياً واحداً فقط ولا يمكن تعيين مسؤولين آخرين' })
})

router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
    const id = Number(req.params.id)
    if (id === req.user.usersID) {
        return res.status(400).json({ error: 'لا يمكنك حذف حسابك الحالي' })
    }

    const result = await db.run(`DELETE FROM users WHERE usersID = ?`, id)
    if (result.changes === 0) {
        return res.status(404).json({ error: 'المستخدم غير موجود' })
    }
    return res.json({ deleted: true })
})

export default router
