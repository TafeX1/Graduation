import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { DatabaseSync } from 'node:sqlite'
import { hashPassword } from './authUtils.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const ROOT_DIR = path.resolve(__dirname, '..')
const DB_PATH = path.join(ROOT_DIR, 'database', 'library.db')
const SCHEMA_PATH = path.join(ROOT_DIR, 'database', 'schema.sql')

export const db = new DatabaseSync(DB_PATH)
db.exec('PRAGMA foreign_keys = ON')

export function initDatabase() {
    const schema = fs.readFileSync(SCHEMA_PATH, 'utf8')
    db.exec(schema)

    // ترقية آمنة لقاعدة البيانات الحالية إن لم يكن عمود cover_image موجوداً
    const bookCols = db.prepare(`PRAGMA table_info(books)`).all()
    if (!bookCols.some((c) => c.name === 'cover_image')) {
        db.exec(`ALTER TABLE books ADD COLUMN cover_image TEXT DEFAULT ''`)
    }

    const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count
    if (userCount > 0) return

    seedInitialData()
}

function seedInitialData() {
    const adminEmail = (process.env.ADMIN_EMAIL || 'admin@library.edu.sa').trim().toLowerCase()
    const adminPass = process.env.ADMIN_PASSWORD || 'Admin@123'
    const adminPassword = hashPassword(adminPass)

    // حساب مسؤول النظام الرئيسي فقط — بدون أي إيميلات تجريبية أو كتب مسبقة
    db.prepare(`
        INSERT INTO users (users_name, first_name, last_name, email, password_hash, phone, age, role, reg_date)
        VALUES (?, ?, ?, ?, ?, ?, ?, 'admin', ?)
    `).run('أ. د. عبد الرحمن المنصور', 'عبد الرحمن', 'المنصور', adminEmail, adminPassword, '0501234567', 40, '٠١ يناير ٢٠٢٥')

    const insertCategory = db.prepare(`
        INSERT INTO categories (name, description, updated_label)
        VALUES (?, ?, ?)
    `)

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
        insertCategory.run(...cat)
    }

    const insertSetting = db.prepare(`
        INSERT INTO library_settings (setting_key, setting_value)
        VALUES (?, ?)
    `)
    insertSetting.run('library_name', 'المكتبة الأكاديمية المركزية')
    insertSetting.run('loan_duration', '14')
}
