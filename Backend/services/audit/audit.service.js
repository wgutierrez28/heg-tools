const { pool } = require('../../config/db');

async function logAction({ userId, action, entity, entityId, detail, ip }) {
  try {
    await pool.execute(
      `INSERT INTO audit_log (user_id, action, entity, entity_id, detail, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId   || null,
        action,
        entity,
        entityId || null,
        detail ? JSON.stringify(detail) : null,
        ip       || null
      ]
    );
  } catch (err) {
    console.error('[AUDIT ERROR]', err.message);
  }
}

module.exports = { logAction };