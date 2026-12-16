import nodemailer from 'nodemailer'

export function hasGmailConfig() {
    const user = process.env.GMAIL_USER?.trim()
    const pass = process.env.GMAIL_APP_PASSWORD?.trim()
    return Boolean(user && pass && !user.includes('your-email@gmail.com') && !pass.includes('xxxx-xxxx'))
}

function hasTwilioConfig() {
    return Boolean(
        process.env.TWILIO_ACCOUNT_SID?.trim() &&
            process.env.TWILIO_AUTH_TOKEN?.trim() &&
            process.env.TWILIO_FROM_NUMBER?.trim()
    )
}

async function sendGmailOtp(toEmail, code, purpose) {
    const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
            user: process.env.GMAIL_USER.trim(),
            pass: process.env.GMAIL_APP_PASSWORD.trim(),
        },
    })

    const subject =
        purpose === 'register'
            ? 'تفعيل حسابك في نظام إدارة المكتبات — رمز التحقق'
            : 'رمز التحقق للدخول إلى نظام إدارة المكتبات'

    const senderName = (process.env.MAIL_FROM_NAME || 'Maktaba').trim()

    await transporter.sendMail({
        from: `"${senderName}" <${process.env.GMAIL_USER.trim()}>`,
        to: toEmail,
        subject,
        html: `
            <div dir="rtl" style="font-family: Tahoma, Arial, sans-serif; max-width: 520px; margin: auto; padding: 24px; border: 1px solid #d6e7e2; border-radius: 14px; background: #f8fbfa;">
                <h2 style="color: #1a3f3a; margin-top: 0;">نظام إدارة المكتبات</h2>
                <p style="color: #334155; font-size: 14px; line-height: 1.7;">
                    رمز التحقق الخاص بك (صالح لمدة 10 دقائق):
                </p>
                <div style="text-align: center; margin: 20px 0;">
                    <span style="display: inline-block; padding: 12px 28px; font-size: 26px; font-weight: bold; letter-spacing: 6px; color: #ffffff; background: #1a3f3a; border-radius: 10px;">
                        ${code}
                    </span>
                </div>
                <p style="color: #64748b; font-size: 12px;">
                    إذا لم تطلب هذا الرمز، يمكنك تجاهل هذه الرسالة بأمان.
                </p>
            </div>
        `,
    })
}

async function sendSmsOtp(toPhone, code) {
    const sid = process.env.TWILIO_ACCOUNT_SID.trim()
    const token = process.env.TWILIO_AUTH_TOKEN.trim()
    const from = process.env.TWILIO_FROM_NUMBER.trim()

    const params = new URLSearchParams({
        To: toPhone,
        From: from,
        Body: `رمز التحقق الخاص بك في نظام إدارة المكتبات هو: ${code} (صالح لمدة 10 دقائق)`,
    })

    const auth = Buffer.from(`${sid}:${token}`).toString('base64')
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: 'POST',
        headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params,
    })

    if (!response.ok) {
        const text = await response.text()
        throw new Error(`SMS delivery failed: ${text}`)
    }
}

export async function sendOtpNotification({ email, phone, code, preferredChannel = 'email', purpose = 'login' }) {
    if (preferredChannel === 'sms' && phone && hasTwilioConfig()) {
        try {
            await sendSmsOtp(phone, code)
            return { delivered: true, channel: 'sms', target: phone }
        } catch (err) {
            console.error('SMS OTP error:', err.message)
        }
    }

    if (email && hasGmailConfig()) {
        try {
            await sendGmailOtp(email, code, purpose)
            return { delivered: true, channel: 'gmail', target: email }
        } catch (err) {
            console.error('Gmail OTP error:', err.message)
        }
    }

    if (phone && hasTwilioConfig()) {
        try {
            await sendSmsOtp(phone, code)
            return { delivered: true, channel: 'sms', target: phone }
        } catch (err) {
            console.error('SMS OTP error:', err.message)
        }
    }

    console.log(`[OTP DEV] ${purpose} code for ${email || phone}: ${code}`)
    return {
        delivered: false,
        channel: preferredChannel === 'sms' && phone ? 'sms' : 'gmail',
        target: preferredChannel === 'sms' && phone ? phone : email,
    }
}
