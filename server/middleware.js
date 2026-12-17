import { db } from './db.js'
import { verifyToken } from './authUtils.js'

export async function requireAuth(req, res, next) {
    const authHeader = req.headers.authorization || ''
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''

    if (!token) {
        return res.status(401).json({ error: 'يرجى تسجيل الدخول أولاً' })
    }

    const payload = verifyToken(token)
    if (!payload) {
        return res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً' })
    }

    try {
        const user = await db.get(
            `SELECT usersID, users_name, first_name, last_name, email, phone, age, role, reg_date
             FROM users WHERE usersID = ?`,
            payload.usersID
        )

        if (!user) {
            return res.status(401).json({ error: 'الحساب غير موجود' })
        }

        req.user = user
        next()
    } catch (err) {
        next(err)
    }
}

export function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'غير مصرح لك بالوصول إلى لوحة المسؤول' })
    }
    next()
}
