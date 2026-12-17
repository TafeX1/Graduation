import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@libsql/client'
import { hashPassword } from './authUtils.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const DB_PATH = path.join(ROOT_DIR, 'database', 'library.db')
const SCHEMA_PATH = path.join(ROOT_DIR, 'database', 'schema.sql')

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim()
const tursoAuthToken = process.env.TURSO_AUTH_TOKEN?.trim()

const client = createClient({
    url: tursoUrl || `file:${DB_PATH}`,
    authToken: tursoUrl ? tursoAuthToken : undefined,
})

export const db = {
    async get(sql, ...args) {
        const res = await client.execute({ sql, args })
        return res.rows[0] ?? null
    },
    async all(sql, ...args) {
        const res = await client.execute({ sql, args })
        return res.rows
    },
    async run(sql, ...args) {
        const res = await client.execute({ sql, args })
        return {
            lastInsertRowid: Number(res.lastInsertRowid ?? 0),
            changes: res.rowsAffected ?? 0,
        }
    },
    async exec(sql) {
        await client.executeMultiple(sql)
    },
}

let initPromise = null

export async function initDatabase() {
    if (initPromise) return initPromise

    initPromise = (async () => {
        const schema = fs.readFileSync(SCHEMA_PATH, 'utf8')
        await db.exec(schema)

        const bookCols = await db.all(`PRAGMA table_info(books)`)
        if (!bookCols.some((c) => c.name === 'cover_image')) {
            await db.exec(`ALTER TABLE books ADD COLUMN cover_image TEXT DEFAULT ''`)
        }

        const row = await db.get('SELECT COUNT(*) AS count FROM users')
        if (Number(row?.count || 0) > 0) return

        await seedInitialData()
    })().catch((err) => {
        initPromise = null
        throw err
    })

    return initPromise
}

async function seedInitialData() {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@library.edu.sa').trim().toLowerCase()
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@123'
    const adminPassword = hashPassword(adminPass)

    await db.run(
        `INSERT INTO users (users_name, first_name, last_name, email, password_hash, phone, age, role, reg_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', ?)`,
        'أ. د. عبد الرحمن المنصور',
        'عبد الرحمن',
        'المنصور',
        adminEmail,
        adminPassword,
        '0501234567',
        40,
        '٠١ يناير ٢٠٢٥'
    )

    const categoriesSeed = [
        ['الأدب', 'الروايات الكلاسيكية، الشعر العربي، والنصوص النقدية', 'الآن'],
        ['التاريخ', 'تاريخ الحضارات الإسلامية والقديمة والآثار', 'الآن'],
        ['الفلسفة', 'الفلسفة الإسلامية والمنطق والفكر الإنساني', 'الآن'],
        ['العمارة', 'العمارة الإسلامية وتخطيط المدن العربية', 'الآن'],
        ['البرمجة وعلوم الحاسب', 'هندسة البرمجيات، قواعد البيانات، والذكاء الاصطناعي', 'الآن'],
        ['العلوم', 'الفيزياء، الكيمياء، والأحياء الفلكية', 'الآن'],
        ['إدارة الأعمال', 'القيادة، التخطيط الاستراتيجي، والتسويق الرقمي', 'الآن'],
    ]

    for (const cat of categoriesSeed) {
        await db.run(
            `INSERT INTO categories (name, description, updated_label) VALUES (?, ?, ?)`,
            ...cat
        )
    }
}
