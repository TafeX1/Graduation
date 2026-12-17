import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@libsql/client'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')

try {
    process.loadEnvFile(path.join(ROOT_DIR, '.env'))
} catch {
    // .env is optional
}

const tursoUrl = process.env.TURSO_DATABASE_URL?.trim()
const tursoToken = process.env.TURSO_AUTH_TOKEN?.trim()

if (!tursoUrl || !tursoToken) {
    console.error('يرجى إضافة TURSO_DATABASE_URL و TURSO_AUTH_TOKEN في ملف .env أولاً')
    process.exit(1)
}

const localDbPath = path.join(ROOT_DIR, 'database', 'library.db')
if (!fs.existsSync(localDbPath)) {
    console.error('لم يتم العثور على قاعدة البيانات المحلية database/library.db')
    process.exit(1)
}

const local = createClient({ url: `file:${localDbPath}` })
const remote = createClient({ url: tursoUrl, authToken: tursoToken })

const TABLES_IN_INSERT_ORDER = [
    'users',
    'categories',
    'books',
    'borrowings',
    'reservations',
    'notifications',
    'library_settings',
]

async function sync() {
    const schema = fs.readFileSync(path.join(ROOT_DIR, 'database', 'schema.sql'), 'utf8')
    await remote.executeMultiple(schema)

    for (const table of [...TABLES_IN_INSERT_ORDER].reverse()) {
        await remote.execute(`DELETE FROM ${table}`)
    }

    for (const table of TABLES_IN_INSERT_ORDER) {
        const res = await local.execute(`SELECT * FROM ${table}`)
        if (res.rows.length === 0) {
            console.log(`${table}: 0 rows`)
            continue
        }

        const cols = res.columns
        const placeholders = cols.map(() => '?').join(', ')
        const sql = `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${placeholders})`

        for (const row of res.rows) {
            const args = cols.map((c) => row[c])
            await remote.execute({ sql, args })
        }
        console.log(`${table}: synced ${res.rows.length} rows`)
    }

    console.log('تم نقل جميع البيانات المحلية إلى Turso بنجاح!')
}

sync().catch((err) => {
    console.error('Sync failed:', err)
    process.exit(1)
})
