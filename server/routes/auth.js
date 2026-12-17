import crypto from 'node:crypto'
import express from 'express'
import { db } from '../db.js'
import { hashPassword, signToken, verifyPassword } from '../authUtils.js'
import { requireAuth } from '../middleware.js'
import { sendOtpNotification } from '../mailer.js'

const router = express.Router()

function generateOtpCode() {
    return String(crypto.randomInt(100000, 999999))
}

function formatArabicRegDate() {
    return new Intl.DateTimeFormat('ar-EG', {
        day: '2-digit',
        month: 'long',
        year: 'numeric',
    }).format(new Date())
}

function serializeUser(row) {
    return {
        id: row.usersID,
        name: row.users_name,
        firstName: row.first_name,
        lastName: row.last_name,
        email: row.email,
        phone: row.phone,
        age: row.age,
        role: row.role,
        regDate: row.reg_date,
    }
}

router.post('/login', async (req, res) => {
    const identifier = String(req.body?.identifier || '').trim()
    const password = String(req.body?.password || '')

    if (!identifier || !password) {
        return res.status(400).json({ error: 'يرجى إدخال اسم المستخدم وكلمة المرور' })
    }

    const normalizedPhone = identifier.replace(/\s+/g, '')
    const user = db
        .prepare(
            `SELECT * FROM users
             WHERE LOWER(email) = LOWER(?)
                OR LOWER(users_name) = LOWER(?)
                OR REPLACE(phone, ' ', '') = ?
             LIMIT 1`
        )
        .get(identifier, identifier, normalizedPhone)

    if (!user || !verifyPassword(password, user.password_hash)) {
        return res.status(401).json({ error: 'بيانات الدخول غير صحيحة' })
    }

    const code = generateOtpCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    db.prepare(`UPDATE otp_codes SET used = 1 WHERE LOWER(email) = LOWER(?) AND purpose = 'login'`).run(
        user.email
    )
    db.prepare(
        `INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'login', ?)`
    ).run(user.email, code, expiresAt)

    const isPhoneLogin = /^[+\d][\d\s-]{6,}$/.test(identifier)
    const delivery = await sendOtpNotification({
        email: user.email,
        phone: user.phone,
        code,
        preferredChannel: isPhoneLogin ? 'sms' : 'email',
        purpose: 'login',
    })

    if (!delivery.delivered) {
        return res.status(503).json({
            error: 'تعذر إرسال رمز التحقق حالياً، تأكد من اتصالك بالإنترنت وحاول مرة أخرى',
        })
    }

    return res.json({
        message: `تم إرسال رمز التحقق إلى ${delivery.channel === 'sms' ? 'رقم هاتفك' : 'بريدك الإلكتروني'}`,
        email: user.email,
        phone: user.phone,
        channel: delivery.channel,
        target: delivery.target,
        delivered: true,
        role: user.role,
    })
})

router.post('/verify-otp', (req, res) => {
    const email = String(req.body?.email || '').trim()
    const code = String(req.body?.code || '').trim()

    if (!email || code.length !== 6) {
        return res.status(400).json({ error: 'يرجى إدخال رمز التحقق المكون من 6 أرقام' })
    }

    const otpRow = db
        .prepare(
            `SELECT * FROM otp_codes
             WHERE LOWER(email) = LOWER(?) AND purpose = 'login' AND used = 0
             ORDER BY otpID DESC LIMIT 1`
        )
        .get(email)

    if (!otpRow || otpRow.code !== code) {
        return res.status(400).json({ error: 'رمز التحقق غير صحيح' })
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ error: 'انتهت صلاحية رمز التحقق، يرجى إعادة الإرسال' })
    }

    db.prepare(`UPDATE otp_codes SET used = 1 WHERE otpID = ?`).run(otpRow.otpID)

    const user = db.prepare(`SELECT * FROM users WHERE LOWER(email) = LOWER(?) LIMIT 1`).get(email)
    if (!user) {
        return res.status(404).json({ error: 'الحساب غير موجود' })
    }

    const token = signToken({
        usersID: user.usersID,
        email: user.email,
        role: user.role,
    })

    return res.json({
        token,
        user: serializeUser(user),
    })
})

router.post('/resend-otp', async (req, res) => {
    const email = String(req.body?.email || '').trim()
    const phone = String(req.body?.phone || '').trim()
    const preferredChannel = String(req.body?.channel || 'email')
    const purpose = String(req.body?.purpose || 'login')
    if (!email) {
        return res.status(400).json({ error: 'البريد الإلكتروني مطلوب' })
    }

    const latestOtp = db
        .prepare(
            `SELECT created_at FROM otp_codes
             WHERE LOWER(email) = LOWER(?) AND purpose = ? AND used = 0
             ORDER BY otpID DESC LIMIT 1`
        )
        .get(email, purpose)

    if (latestOtp?.created_at) {
        const createdMs = new Date(`${latestOtp.created_at}Z`).getTime()
        if (!Number.isNaN(createdMs) && Date.now() - createdMs < 60 * 1000) {
            return res.status(429).json({
                error: 'يرجى الانتظار حتى انتهاء العداد قبل إعادة إرسال الرمز',
            })
        }
    }

    const code = generateOtpCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    db.prepare(`UPDATE otp_codes SET used = 1 WHERE LOWER(email) = LOWER(?) AND purpose = ?`).run(
        email,
        purpose
    )
    db.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, ?, ?)`).run(
        email,
        code,
        purpose,
        expiresAt
    )

    const delivery = await sendOtpNotification({
        email,
        phone,
        code,
        preferredChannel,
        purpose,
    })

    if (!delivery.delivered) {
        return res.status(503).json({
            error: 'تعذر إعادة إرسال رمز التحقق حالياً، تأكد من اتصالك بالإنترنت وحاول مرة أخرى',
        })
    }

    return res.json({
        message: 'تم إرسال رمز تحقق جديد',
        delivered: true,
        channel: delivery.channel,
        target: delivery.target,
    })
})

router.post('/register', async (req, res) => {
    const firstName = String(req.body?.firstName || '').trim()
    const lastName = String(req.body?.lastName || '').trim()
    const age = Number(req.body?.age)
    const phone = String(req.body?.phone || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    if (!firstName || !lastName || !email || !password) {
        return res.status(400).json({ error: 'يرجى استكمال جميع الحقول المطلوبة' })
    }

    if (password.length < 8) {
        return res.status(400).json({ error: 'يجب ألا تقل كلمة المرور عن 8 أحرف' })
    }

    const existing = db.prepare(`SELECT usersID FROM users WHERE LOWER(email) = LOWER(?)`).get(email)
    if (existing) {
        return res.status(409).json({ error: 'هذا البريد الإلكتروني مسجل بالفعل' })
    }

    const fullName = `${firstName} ${lastName}`.trim()
    const passwordHash = hashPassword(password)
    const regDate = formatArabicRegDate()

    const result = db
        .prepare(
            `INSERT INTO users (users_name, first_name, last_name, email, password_hash, phone, age, role, reg_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, 'user', ?)`
        )
        .run(fullName, firstName, lastName, email, passwordHash, phone, Number.isNaN(age) ? 20 : age, regDate)

    const userId = result.lastInsertRowid

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (?, 'user', ?, 'home', 0)`
    ).run(userId, `مرحباً بك في دار الكتب يا ${firstName}`)

    db.prepare(
        `INSERT INTO notifications (usersID, target_role, title, target_section, is_read)
         VALUES (NULL, 'admin', ?, 'users', 0)`
    ).run(`تم تسجيل مستخدم جديد: ${fullName}`)

    const code = generateOtpCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    db.prepare(
        `INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'register', ?)`
    ).run(email, code, expiresAt)

    const delivery = await sendOtpNotification({
        email,
        phone,
        code,
        preferredChannel: 'email',
        purpose: 'register',
    })

    if (!delivery.delivered) {
        db.prepare(`DELETE FROM users WHERE usersID = ?`).run(userId)
        return res.status(503).json({
            error: 'تعذر إرسال رمز التحقق حالياً، تأكد من اتصالك بالإنترنت وحاول مرة أخرى',
        })
    }

    return res.status(201).json({
        message: 'تم إنشاء الحساب وإرسال رمز التأكيد إلى بريدك الإلكتروني',
        email,
        phone,
        role: 'user',
        delivered: true,
        channel: delivery.channel,
        target: delivery.target,
    })
})

router.post('/register-verify', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const code = String(req.body?.code || '').trim()

    if (!email || code.length !== 6) {
        return res.status(400).json({ error: 'يرجى إدخال رمز التحقق المكون من 6 أرقام' })
    }

    const otpRow = db
        .prepare(
            `SELECT * FROM otp_codes
             WHERE LOWER(email) = LOWER(?) AND purpose = 'register' AND used = 0
             ORDER BY otpID DESC LIMIT 1`
        )
        .get(email)

    if (!otpRow || otpRow.code !== code) {
        return res.status(400).json({ error: 'رمز التحقق غير صحيح' })
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ error: 'انتهت صلاحية رمز التحقق، يرجى إعادة الإرسال' })
    }

    db.prepare(`UPDATE otp_codes SET used = 1 WHERE otpID = ?`).run(otpRow.otpID)

    return res.json({
        verified: true,
        email,
        role: 'user',
        verifiedAt: new Date().toISOString(),
    })
})

router.post('/forgot-password', async (req, res) => {
    const identifier = String(req.body?.identifier || '').trim()
    if (!identifier) {
        return res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني أو اسم المستخدم' })
    }

    const user = db
        .prepare(
            `SELECT usersID, email FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(users_name) = LOWER(?) LIMIT 1`
        )
        .get(identifier, identifier)

    if (!user) {
        return res.status(404).json({ error: 'لم يتم العثور على حساب مطابق لهذه البيانات' })
    }

    const latestOtp = db
        .prepare(
            `SELECT created_at FROM otp_codes WHERE LOWER(email) = LOWER(?) AND purpose = 'reset' AND used = 0 ORDER BY otpID DESC LIMIT 1`
        )
        .get(user.email)

    if (req.body?.isResend && latestOtp?.created_at) {
        const createdMs = new Date(`${latestOtp.created_at}Z`).getTime()
        if (!Number.isNaN(createdMs) && Date.now() - createdMs < 60 * 1000) {
            return res.status(429).json({
                error: 'يرجى الانتظار حتى انتهاء العداد قبل إعادة إرسال الرمز',
            })
        }
    }

    const code = generateOtpCode()
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString()

    db.prepare(`UPDATE otp_codes SET used = 1 WHERE LOWER(email) = LOWER(?) AND purpose = 'reset' AND used = 0`).run(
        user.email
    )

    db.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'reset', ?)`).run(
        user.email,
        code,
        expiresAt
    )

    const delivery = await sendOtpNotification({
        email: user.email,
        code,
        preferredChannel: 'email',
        purpose: 'reset',
    })

    if (!delivery.delivered) {
        return res.status(503).json({
            error: 'تعذر إرسال رمز التحقق حالياً، تأكد من اتصالك بالإنترنت وحاول مرة أخرى',
        })
    }

    return res.json({
        email: user.email,
        message: 'تم إرسال رمز التحقق إلى بريدك الإلكتروني',
    })
})

router.post('/reset-password', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase()
    const code = String(req.body?.code || '').trim()
    const newPassword = String(req.body?.newPassword || '')

    if (!email || !code || !newPassword) {
        return res.status(400).json({ error: 'يرجى إدخال رمز التحقق وكلمة المرور الجديدة' })
    }

    const hasValidPassword =
        newPassword.length >= 8 &&
        /[a-z]/.test(newPassword) &&
        /[A-Z]/.test(newPassword) &&
        /\d/.test(newPassword) &&
        /[^A-Za-z0-9]/.test(newPassword)

    if (!hasValidPassword) {
        return res.status(400).json({
            error: 'كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل، حرف كبير وصغير، رقم، ورمز خاص',
        })
    }

    const otpRow = db
        .prepare(
            `SELECT otpID, code, expires_at FROM otp_codes
             WHERE LOWER(email) = LOWER(?) AND purpose = 'reset' AND used = 0
             ORDER BY otpID DESC LIMIT 1`
        )
        .get(email)

    if (!otpRow || otpRow.code !== code) {
        return res.status(400).json({ error: 'رمز التحقق غير صحيح' })
    }

    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
        return res.status(400).json({ error: 'انتهت صلاحية رمز التحقق، يرجى طلب رمز جديد' })
    }

    const nextHash = hashPassword(newPassword)
    db.prepare(`UPDATE otp_codes SET used = 1 WHERE otpID = ?`).run(otpRow.otpID)
    db.prepare(`UPDATE users SET password_hash = ? WHERE LOWER(email) = LOWER(?)`).run(nextHash, email)

    return res.json({
        email,
        updatedAt: new Date().toISOString(),
        message: 'تم تغيير كلمة المرور بنجاح',
    })
})

router.post('/change-password', requireAuth, (req, res) => {
    const currentPassword = String(req.body?.current || '')
    const nextPassword = String(req.body?.next || '')

    if (!currentPassword || nextPassword.length < 6) {
        return res.status(400).json({ error: 'يرجى إدخال كلمة المرور الحالية والجديدة (6 أحرف على الأقل)' })
    }

    const row = db.prepare(`SELECT password_hash FROM users WHERE usersID = ?`).get(req.user.usersID)
    if (!row || !verifyPassword(currentPassword, row.password_hash)) {
        return res.status(400).json({ error: 'كلمة المرور الحالية غير صحيحة' })
    }

    const nextHash = hashPassword(nextPassword)
    db.prepare(`UPDATE users SET password_hash = ? WHERE usersID = ?`).run(nextHash, req.user.usersID)

    return res.json({ message: 'تم تغيير كلمة المرور بنجاح' })
})

router.get('/me', requireAuth, (req, res) => {
    return res.json({ user: serializeUser(req.user) })
})

export default router
