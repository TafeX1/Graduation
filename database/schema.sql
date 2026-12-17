-- نظام إدارة مكتبة أكاديمية الشروق — قاعدة البيانات (SQLite)

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    usersID        INTEGER PRIMARY KEY AUTOINCREMENT,
    users_name     TEXT NOT NULL,
    first_name     TEXT NOT NULL,
    last_name      TEXT NOT NULL,
    email          TEXT NOT NULL UNIQUE,
    password_hash  TEXT NOT NULL,
    phone          TEXT DEFAULT '',
    age            INTEGER DEFAULT 20,
    role           TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    reg_date       TEXT NOT NULL,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS categories (
    categoryID     INTEGER PRIMARY KEY AUTOINCREMENT,
    name           TEXT NOT NULL UNIQUE,
    description    TEXT DEFAULT '',
    updated_label  TEXT DEFAULT 'الآن',
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS books (
    booksID           INTEGER PRIMARY KEY AUTOINCREMENT,
    title             TEXT NOT NULL,
    author            TEXT NOT NULL,
    category          TEXT NOT NULL,
    language          TEXT NOT NULL DEFAULT 'العربية',
    pages             INTEGER NOT NULL DEFAULT 250,
    year              TEXT NOT NULL DEFAULT '2024',
    description       TEXT DEFAULT '',
    quantity          INTEGER NOT NULL DEFAULT 1,
    available_copies  INTEGER NOT NULL DEFAULT 1,
    is_rentable       INTEGER NOT NULL DEFAULT 1,
    cover_bg          TEXT NOT NULL DEFAULT 'bg-gradient-to-b from-[#234B4A] to-[#0f2625]',
    cover_image       TEXT DEFAULT '',
    is_new            INTEGER NOT NULL DEFAULT 0,
    is_suggested      INTEGER NOT NULL DEFAULT 0,
    created_at        TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS borrowings (
    borrowID          INTEGER PRIMARY KEY AUTOINCREMENT,
    usersID           INTEGER NOT NULL,
    booksID           INTEGER NOT NULL,
    time_rental_data  TEXT NOT NULL,
    due_date          TEXT NOT NULL,
    time_return_data  TEXT NULL,
    status            TEXT NOT NULL DEFAULT 'سارية',
    renewed           INTEGER NOT NULL DEFAULT 0,
    created_at        TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usersID) REFERENCES users(usersID) ON DELETE CASCADE,
    FOREIGN KEY (booksID) REFERENCES books(booksID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reservations (
    reservationID  INTEGER PRIMARY KEY AUTOINCREMENT,
    usersID        INTEGER NOT NULL,
    booksID        INTEGER NOT NULL,
    reserved_at    TEXT NOT NULL,
    status         TEXT NOT NULL DEFAULT 'waiting',
    note           TEXT DEFAULT '',
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usersID) REFERENCES users(usersID) ON DELETE CASCADE,
    FOREIGN KEY (booksID) REFERENCES books(booksID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS notifications (
    notificationID  INTEGER PRIMARY KEY AUTOINCREMENT,
    usersID         INTEGER NULL,
    target_role     TEXT NOT NULL DEFAULT 'user',
    title           TEXT NOT NULL,
    target_section  TEXT DEFAULT '',
    is_read         INTEGER NOT NULL DEFAULT 0,
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (usersID) REFERENCES users(usersID) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS otp_codes (
    otpID       INTEGER PRIMARY KEY AUTOINCREMENT,
    email       TEXT NOT NULL,
    code        TEXT NOT NULL,
    purpose     TEXT NOT NULL DEFAULT 'login',
    expires_at  TEXT NOT NULL,
    used        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS library_settings (
    setting_key    TEXT PRIMARY KEY,
    setting_value  TEXT NOT NULL
);
