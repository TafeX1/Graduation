import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import cors from 'cors'
import { initDatabase } from './db.js'
import { hasGmailConfig } from './mailer.js'
import authRoutes from './routes/auth.js'
import booksRoutes from './routes/books.js'
import usersRoutes from './routes/users.js'
import borrowingsRoutes from './routes/borrowings.js'
import reservationsRoutes from './routes/reservations.js'
import notificationsRoutes from './routes/notifications.js'
import settingsRoutes from './routes/settings.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

try {
    process.loadEnvFile(path.join(ROOT_DIR, '.env'))
} catch {
    // .env is optional in local development
}

const PORT = Number(process.env.PORT) || 5000

const app = express()
app.use(cors())
app.use(express.json({ limit: '5mb' }))

app.use('/api', async (_req, _res, next) => {
    try {
        await initDatabase()
        next()
    } catch (err) {
        next(err)
    }
})

app.get('/api/health', (req, res) => {
    res.json({
        ok: true,
        database: process.env.TURSO_DATABASE_URL ? 'turso' : 'sqlite',
        timestamp: new Date().toISOString(),
    })
})

app.use('/api/auth', authRoutes)
app.use('/api/books', booksRoutes)
app.use('/api/users', usersRoutes)
app.use('/api', borrowingsRoutes)
app.use('/api', reservationsRoutes)
app.use('/api/notifications', notificationsRoutes)
app.use('/api/admin', settingsRoutes)

const distDir = path.join(ROOT_DIR, 'dist')
if (fs.existsSync(distDir)) {
    app.use(express.static(distDir))
}

app.use((err, req, res, _next) => {
    console.error('Server Error:', err)
    res.status(500).json({ error: 'حدث خطأ داخلي في الخادم' })
})

if (!process.env.VERCEL) {
    initDatabase()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`Library Backend running on http://localhost:${PORT}`)
                if (hasGmailConfig()) {
                    console.log(`Gmail Real OTP: ACTIVE (${process.env.GMAIL_USER})`)
                } else {
                    console.log(
                        'Gmail Real OTP: NOT CONFIGURED (edit .env with GMAIL_USER and GMAIL_APP_PASSWORD)'
                    )
                }
            })
        })
        .catch((err) => {
            console.error('Database initialization failed:', err)
            process.exit(1)
        })
}

export default app
