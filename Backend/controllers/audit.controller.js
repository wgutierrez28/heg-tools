// =============================================================
// controllers/audit.controller.js
// Sección 5.2: Trazabilidad — historial de acciones por entidad,
// por usuario y timeline completo. Solo admin y supervisor acceden.
// =============================================================

const { pool } = require('../config/db');

async function getLog(req, res, next) {
  try {
    const { entity, entity_id, user_id, limit = 50, offset = 0 } = req.query;

    let sql = `
      SELECT a.id, a.action, a.entity, a.entity_id, a.detail,
             a.ip_address, a.created_at,
             u.name AS user_name, u.email AS user_email
      FROM audit_log a
      LEFT JOIN users u ON a.user_id = u.id
      WHERE 1=1`;
    const params = [];

    if (entity)    { sql += ' AND a.entity = ?';    params.push(entity); }
    if (entity_id) { sql += ' AND a.entity_id = ?'; params.push(entity_id); }
    if (user_id)   { sql += ' AND a.user_id = ?';   params.push(user_id); }

    sql += ' ORDER BY a.created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const [rows]    = await pool.execute(sql, params);
    const [[{total}]] = await pool.execute(
      'SELECT COUNT(*) AS total FROM audit_log WHERE 1=1' +
      (entity    ? ' AND entity = ?'    : '') +
      (entity_id ? ' AND entity_id = ?' : '') +
      (user_id   ? ' AND user_id = ?'   : ''),
      params.slice(0, -2)
    );

    res.json({ data: rows, total, limit: parseInt(limit), offset: parseInt(offset) });
  } catch (err) { next(err); }
}

// Historial específico de una herramienta (vista de trazabilidad por activo)
async function getToolHistory(req, res, next) {
  try {
    const { id } = req.params;

    const [loans] = await pool.execute(
      `SELECT l.*, u.name AS requester_name, ua.name AS approver_name
       FROM loans l
       JOIN users u       ON l.requested_by = u.id
       LEFT JOIN users ua ON l.approved_by  = ua.id
       WHERE l.tool_id = ?
       ORDER BY l.created_at DESC`,
      [id]
    );

    const [auditEntries] = await pool.execute(
      `SELECT a.*, u.name AS user_name
       FROM audit_log a LEFT JOIN users u ON a.user_id = u.id
       WHERE a.entity = 'tools' AND a.entity_id = ?
       ORDER BY a.created_at DESC`,
      [id]
    );

    res.json({ loans, auditEntries });
  } catch (err) { next(err); }
}

module.exports = { getLog, getToolHistory };
