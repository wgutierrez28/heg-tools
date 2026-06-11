// =============================================================
// controllers/loans.controller.js
// Sección 5.3 / Objetivo específico 3:
// Flujo completo:
//   técnico solicita (POST /loans)
//     → supervisor aprueba/rechaza (PATCH /loans/:id/status)
//       → técnico registra devolución (PATCH /loans/:id/return)
//
// La actualización automática del inventario ocurre dentro de
// transacciones SQL para garantizar consistencia: si falla el
// UPDATE de loans, el UPDATE de tools también se revierte.
// =============================================================

const { pool }      = require('../config/db');
const { logAction } = require('../services/audit/audit.service');

async function getAll(req, res, next) {
  try {
    const { status, tool_id, user_id } = req.query;

    // Los técnicos solo ven sus propios préstamos (privacidad operativa)
    const isTecnico = req.user.role === 'tecnico';
    let sql = `
      SELECT l.*, t.name AS tool_name, t.code AS tool_code,
             ur.name AS requester_name, ua.name AS approver_name
      FROM loans l
      JOIN tools t      ON l.tool_id      = t.id
      JOIN users ur     ON l.requested_by = ur.id
      LEFT JOIN users ua ON l.approved_by  = ua.id
      WHERE 1=1`;
    const params = [];

    if (isTecnico) { sql += ' AND l.requested_by = ?'; params.push(req.user.id); }
    else if (user_id) { sql += ' AND l.requested_by = ?'; params.push(user_id); }

    if (status)  { sql += ' AND l.status = ?';  params.push(status); }
    if (tool_id) { sql += ' AND l.tool_id = ?'; params.push(tool_id); }

    sql += ' ORDER BY l.created_at DESC';
    const [rows] = await pool.execute(sql, params);
    res.json(rows);
  } catch (err) { next(err); }
}

async function getOne(req, res, next) {
  try {
    const [rows] = await pool.execute(
      `SELECT l.*, t.name AS tool_name, t.code AS tool_code,
              ur.name AS requester_name, ua.name AS approver_name
       FROM loans l
       JOIN tools t       ON l.tool_id      = t.id
       JOIN users ur      ON l.requested_by = ur.id
       LEFT JOIN users ua ON l.approved_by  = ua.id
       WHERE l.id = ?`,
      [req.params.id]
    );
    if (!rows[0]) return res.status(404).json({ error: 'Préstamo no encontrado' });
    res.json(rows[0]);
  } catch (err) { next(err); }
}

// Técnico solicita un préstamo — queda en estado 'pendiente'
async function request(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { tool_id, quantity = 1, expected_return, notes } = req.body;

    if (!tool_id) return res.status(400).json({ error: 'tool_id es requerido' });

    await conn.beginTransaction();

    // Verificar disponibilidad dentro de la transacción para evitar race condition
    const [[tool]] = await conn.execute(
      'SELECT id, name, quantity_available FROM tools WHERE id = ? AND active = TRUE FOR UPDATE',
      [tool_id]
    );
    if (!tool) { await conn.rollback(); return res.status(404).json({ error: 'Herramienta no encontrada' }); }
    if (tool.quantity_available < quantity) {
      await conn.rollback();
      return res.status(409).json({ error: `Solo hay ${tool.quantity_available} unidades disponibles` });
    }

    const [result] = await conn.execute(
      `INSERT INTO loans (tool_id, requested_by, quantity, expected_return, notes)
       VALUES (?, ?, ?, ?, ?)`,
      [tool_id, req.user.id, quantity, expected_return || null, notes || null]
    );

    await conn.commit();

    await logAction({
      userId: req.user.id, action: 'LOAN_REQUESTED', entity: 'loans',
      entityId: result.insertId,
      detail: { before: null, after: { tool_id, quantity, status: 'pendiente' } },
      ip: req.ip
    });

    res.status(201).json({ id: result.insertId, message: 'Solicitud registrada, pendiente de aprobación' });
  } catch (err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}

// Supervisor aprueba o rechaza — si aprueba, descuenta inventario
// Sección 5.3: actualización automática del inventario al aprobar
async function updateStatus(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id }     = req.params;
    const { status, notes } = req.body;

    if (!['aprobado', 'rechazado'].includes(status)) {
      return res.status(400).json({ error: "status debe ser 'aprobado' o 'rechazado'" });
    }

    await conn.beginTransaction();

    const [[loan]] = await conn.execute(
      'SELECT * FROM loans WHERE id = ? FOR UPDATE', [id]
    );
    if (!loan) { await conn.rollback(); return res.status(404).json({ error: 'Préstamo no encontrado' }); }
    if (loan.status !== 'pendiente') {
      await conn.rollback();
      return res.status(409).json({ error: 'Solo se pueden aprobar/rechazar préstamos pendientes' });
    }

    // Sección 5.3: actualización automática del inventario al aprobar
    if (status === 'aprobado') {
      const [[tool]] = await conn.execute(
        'SELECT quantity_available FROM tools WHERE id = ? FOR UPDATE', [loan.tool_id]
      );
      if (tool.quantity_available < loan.quantity) {
        await conn.rollback();
        return res.status(409).json({ error: 'Stock insuficiente al momento de aprobar' });
      }
      await conn.execute(
        'UPDATE tools SET quantity_available = quantity_available - ? WHERE id = ?',
        [loan.quantity, loan.tool_id]
      );
    }

    await conn.execute(
      `UPDATE loans SET status = ?, approved_by = ?, approval_date = NOW(), notes = COALESCE(?, notes)
       WHERE id = ?`,
      [status, req.user.id, notes || null, id]
    );

    await conn.commit();

    await logAction({
      userId: req.user.id,
      action: status === 'aprobado' ? 'LOAN_APPROVED' : 'LOAN_REJECTED',
      entity: 'loans', entityId: id,
      detail: { before: { status: 'pendiente' }, after: { status } },
      ip: req.ip
    });

    res.json({ message: `Préstamo ${status}` });
  } catch (err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}

// Técnico registra la devolución — libera el inventario
// Sección 5.3: devolución registra fecha y estado, libera la herramienta
async function returnLoan(req, res, next) {
  const conn = await pool.getConnection();
  try {
    const { id } = req.params;
    const { return_condition = 'buena', notes } = req.body;

    await conn.beginTransaction();

    const [[loan]] = await conn.execute(
      'SELECT * FROM loans WHERE id = ? FOR UPDATE', [id]
    );
    if (!loan) { await conn.rollback(); return res.status(404).json({ error: 'Préstamo no encontrado' }); }
    if (loan.status !== 'aprobado') {
      await conn.rollback();
      return res.status(409).json({ error: 'Solo se pueden devolver préstamos aprobados' });
    }

    // Verificar que el técnico devuelve su propio préstamo (o es admin/supervisor)
    if (req.user.role === 'tecnico' && loan.requested_by !== req.user.id) {
      await conn.rollback();
      return res.status(403).json({ error: 'No puedes devolver un préstamo ajeno' });
    }

    await conn.execute(
      `UPDATE loans
       SET status = 'devuelto', actual_return_date = NOW(), return_condition = ?, notes = COALESCE(?, notes)
       WHERE id = ?`,
      [return_condition, notes || null, id]
    );

    // Libera el stock; también actualiza el estado de la herramienta si llegó dañada
    await conn.execute(
      `UPDATE tools
       SET quantity_available = quantity_available + ?,
           condition_status   = ?
       WHERE id = ?`,
      [loan.quantity, return_condition, loan.tool_id]
    );

    await conn.commit();

    await logAction({
      userId: req.user.id, action: 'LOAN_RETURNED', entity: 'loans', entityId: id,
      detail: { before: { status: 'aprobado' }, after: { status: 'devuelto', return_condition } },
      ip: req.ip
    });

    res.json({ message: 'Devolución registrada, inventario actualizado' });
  } catch (err) { await conn.rollback(); next(err); }
  finally { conn.release(); }
}

// Dashboard: resumen para cada rol
// Sección 5.2: Dashboard por rol con métricas relevantes
async function getDashboardStats(req, res, next) {
  try {
    const { role, id } = req.user;
    const stats = {};

    if (role === 'admin' || role === 'supervisor') {
      const [[pending]]  = await pool.execute("SELECT COUNT(*) AS count FROM loans WHERE status = 'pendiente'");
      const [[active]]   = await pool.execute("SELECT COUNT(*) AS count FROM loans WHERE status = 'aprobado'");
      const [[total]]    = await pool.execute('SELECT COUNT(*) AS count FROM tools WHERE active = TRUE');
      const [[noStock]]  = await pool.execute('SELECT COUNT(*) AS count FROM tools WHERE quantity_available = 0 AND active = TRUE');
      stats.pendingLoans  = pending.count;
      stats.activeLoans   = active.count;
      stats.totalTools    = total.count;
      stats.outOfStock    = noStock.count;

      // Últimas 5 solicitudes pendientes para el widget de aprobaciones rápidas
      const [pendingList] = await pool.execute(
        `SELECT l.id, t.name AS tool_name, u.name AS requester_name, l.request_date, l.quantity
         FROM loans l
         JOIN tools t ON l.tool_id = t.id
         JOIN users u ON l.requested_by = u.id
         WHERE l.status = 'pendiente'
         ORDER BY l.request_date ASC LIMIT 5`
      );
      stats.pendingList = pendingList;
    }

    if (role === 'tecnico') {
      const [[myActive]]  = await pool.execute("SELECT COUNT(*) AS count FROM loans WHERE requested_by = ? AND status = 'aprobado'",  [id]);
      const [[myPending]] = await pool.execute("SELECT COUNT(*) AS count FROM loans WHERE requested_by = ? AND status = 'pendiente'", [id]);
      const [[myTotal]]   = await pool.execute('SELECT COUNT(*) AS count FROM loans WHERE requested_by = ?', [id]);
      stats.myActiveLoans  = myActive.count;
      stats.myPendingLoans = myPending.count;
      stats.myTotalLoans   = myTotal.count;
    }

    res.json(stats);
  } catch (err) { next(err); }
}

module.exports = { getAll, getOne, request, updateStatus, returnLoan, getDashboardStats };
