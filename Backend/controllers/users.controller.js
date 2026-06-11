// =============================================================
// controllers/users.controller.js
// Sección 5.1: Gestión de usuarios (solo Administrador).
// El admin crea, edita y habilita/deshabilita cuentas.
// Las contraseñas se hashean con bcrypt antes de persistir.
// =============================================================

const bcrypt     = require('bcrypt');
const { pool }   = require('../config/db');
const { logAction } = require('../services/audit/audit.service');

const SALT_ROUNDS = 10;

async function getAll(_req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.active, u.created_at,
              r.name AS role, r.label AS role_label
       FROM users u JOIN roles r ON u.role_id = r.id
       ORDER BY u.name`
    );
    res.json(rows);
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT u.id, u.name, u.email, u.active,
              r.name AS role, r.label AS role_label
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Usuario no encontrado' });
    res.json(rows[0]);
  } catch (err) { next(err); }
}

async function create(req, res, next) {
  try {
    const { name, email, password, role_id } = req.body;
    if (!name || !email || !password || !role_id) {
      return res.status(400).json({ error: 'name, email, password y role_id son requeridos' });
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    const [result] = await pool.execute(
      'INSERT INTO users (name, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
      [name, email, password_hash, role_id]
    );

    await logAction({
      userId: req.user.id, action: 'USER_CREATED', entity: 'users',
      entityId: result.insertId,
      detail: { before: null, after: { name, email, role_id } },
      ip: req.ip
    });

    res.status(201).json({ id: result.insertId, message: 'Usuario creado' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ error: 'El email ya está registrado' });
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const { id } = req.params;
    const [[current]] = await pool.execute('SELECT * FROM users WHERE id = ?', [id]);
    if (!current) return res.status(404).json({ error: 'Usuario no encontrado' });

    const { name, email, password, role_id, active } = req.body;
    const password_hash = password ? await bcrypt.hash(password, SALT_ROUNDS) : current.password_hash;

    await pool.execute(
      `UPDATE users SET name = ?, email = ?, password_hash = ?, role_id = ?, active = ? WHERE id = ?`,
      [name ?? current.name, email ?? current.email, password_hash,
       role_id ?? current.role_id, active !== undefined ? active : current.active, id]
    );

    await logAction({
      userId: req.user.id, action: 'USER_UPDATED', entity: 'users', entityId: id,
      detail: { before: { name: current.name, role_id: current.role_id }, after: { name, role_id } },
      ip: req.ip
    });

    res.json({ message: 'Usuario actualizado' });
  } catch (err) { next(err); }
}

module.exports = { getAll, getOne, create, update };
