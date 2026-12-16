import crypto from 'node:crypto'

const TOKEN_SECRET = process.env.JWT_SECRET || 'shorouk-library-secret-key-2026'

export function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex')
    const derived = crypto.scryptSync(password, salt, 64).toString('hex')
    return `${salt}:${derived}`
}

export function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false
    const [salt, key] = storedHash.split(':')
    const derivedBuffer = crypto.scryptSync(password, salt, 64)
    const keyBuffer = Buffer.from(key, 'hex')
    if (derivedBuffer.length !== keyBuffer.length) return false
    return crypto.timingSafeEqual(derivedBuffer, keyBuffer)
}

function base64UrlEncode(value) {
    return Buffer.from(JSON.stringify(value)).toString('base64url')
}

function base64UrlDecode(segment) {
    return JSON.parse(Buffer.from(segment, 'base64url').toString('utf8'))
}

export function signToken(payload) {
    const fullPayload = {
        ...payload,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    }
    const body = base64UrlEncode(fullPayload)
    const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url')
    return `${body}.${sig}`
}

export function verifyToken(token) {
    if (!token || !token.includes('.')) return null
    const [body, sig] = token.split('.')
    const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(body).digest('base64url')
    const sigBuf = Buffer.from(sig)
    const expectedBuf = Buffer.from(expectedSig)
    if (sigBuf.length !== expectedBuf.length) return null
    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null
    const decoded = base64UrlDecode(body)
    if (!decoded.exp || decoded.exp < Date.now()) return null
    return decoded
}
