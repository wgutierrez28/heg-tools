// =============================================================
// controllers/tools.controller.js
// Sección 5.2/5.3: CRUD del catálogo de herramientas.
// Solo admin y supervisor pueden crear, editar o dar de baja.
// Los técnicos solo consultan (GET) para saber disponibilidad.
// La eliminación es lógica (active = false) para preservar
// la trazabilidad histórica de préstamos anteriores.
// =============================================================

const { pool }       = require('../config/db');
const { logAction }  = require('../services/audit/audit.service');

async function getAll(req, res, next) {
  try {
    const { category, available } = req.query;
    let sql    = 'SELECT * FROM tools WHERE active = TRUE';
    const params = [];

    if (category) { sql += ' AND category = ?';           params.push(category); }
    if (available === 'true') { sql += ' AND quantity_available > 0'; }

    sql += ' ORDER BY name';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.execute('SELECT * FROM tools WHERE id = ? AND active = TRUE', [req.params.id]);
    if (!rows[0]) return res.status(404).json({ error: 'Herramienta no encontrada' });
    res.json(rows[0]);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { code, name, description, category, quantity_total, condition_status } = req.body;

    if (!code || !name || !quantity_total) {
      return res.status(400).json({ error: 'code, name y quantity_total son requeridos' });
    }

    const [result] = await pool.execute(
      `INSERT INTO tools (code, name, description, category, quantity_total, quantity_available, condition_status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [code, name, description || null, category || null,
       quantity_total, quantity_total,   // al crear, disponibles = total
       condition_status || 'buena']
    );

    await logAction({
      userId: req.user.id, action: 'TOOL_CREATED', entity: 'tools',
      entityId: result.insertId,
      detail: { before: null, after: { code, name, quantity_total } },
      ip: req.ip
    });

    res.status(201).json({ id: result.insertId, message: 'Herramienta creada' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'El código ya existe' });
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const [current] = await pool.execute('SELECT * FROM tools WHERE id = ? AND active = TRUE', [id]);
    if (!current[0]) return res.status(404).json({ error: 'Herramienta no encontrada' });

    const { name, description, category, condition_status } = req.body;

    // Solo se actualizan campos editables; quantity_available se gestiona
    // exclusivamente a través del flujo de préstamos (Sección 5.3)
    await pool.execute(
      `UPDATE tools SET name = ?, description = ?, category = ?, condition_status = ? WHERE id = ?`,
      [name || current[0].name, description ?? current[0].description,
       category ?? current[0].category, condition_status || current[0].condition_status, id]
    );

    await logAction({
      userId: req.user.id, action: 'TOOL_UPDATED', entity: 'tools', entityId: id,
      detail: { before: current[0], after: req.body }, ip: req.ip
    });

    res.json({ message: 'Herramienta actualizada' });
  } catch (err) { next(err); }
}

// Baja lógica: no se elimina el registro para conservar el historial
async function remove(req, res, next) {
  try {
    const { id } = req.params;
    const [current] = await pool.execute('SELECT * FROM tools WHERE id = ? AND active = TRUE', [id]);
    if (!current[0]) return res.status(404).json({ error: 'Herramienta no encontrada' });

    await pool.execute('UPDATE tools SET active = FALSE WHERE id = ?', [id]);

    await logAction({
      userId: req.user.id, action: 'TOOL_DELETED', entity: 'tools', entityId: id,
      detail: { before: { active: true }, after: { active: false } }, ip: req.ip
    });

    res.json({ message: 'Herramienta deshabilitada' });
  } catch (err) { next(err); }
}

module.exports = { getAll, getOne, create, update, remove };
