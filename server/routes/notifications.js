import express from 'express'
import { db } from '../db.js'
import { requireAuth } from '../middleware.js'

const router = express.Router()

function formatNotif(row) {
    return {
        id: row.notificationID,
        title: row.title,
        target: row.target_section || 'home',
        unread: !row.is_read,
        time: row.created_at ? row.created_at.slice(0, 16).replace('T', ' ') : 'الآن',
    }
}

router.get('/', requireAuth, (req, res) => {
    const rows =
        req.user.role === 'admin'
            ? db
                  .prepare(
                      `SELECT * FROM notifications WHERE target_role = 'admin' ORDER BY notificationID DESC LIMIT 15`
                  )
                  .all()
            : db
                  .prepare(
                      `SELECT * FROM notifications WHERE usersID = ? ORDER BY notificationID DESC LIMIT 15`
                  )
                  .all(req.user.usersID)

    return res.json({ notifications: rows.map(formatNotif) })
})

router.patch('/read-all', requireAuth, (req, res) => {
    if (req.user.role === 'admin') {
        db.prepare(`UPDATE notifications SET is_read = 1 WHERE target_role = 'admin'`).run()
    } else {
        db.prepare(`UPDATE notifications SET is_read = 1 WHERE usersID = ?`).run(req.user.usersID)
    }
    return res.json({ updated: true })
})

router.patch('/:id/read', requireAuth, (req, res) => {
    const id = Number(req.params.id)
    if (req.user.role === 'admin') {
        db.prepare(`UPDATE notifications SET is_read = 1 WHERE notificationID = ? AND target_role = 'admin'`).run(id)
    } else {
        db.prepare(`UPDATE notifications SET is_read = 1 WHERE notificationID = ? AND usersID = ?`).run(
            id,
            req.user.usersID
        )
    }
    return res.json({ updated: true })
})

export default router
