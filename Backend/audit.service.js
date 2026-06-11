// =============================================================
// services/audit/audit.service.js
// Sección 5.2 / Objetivo específico 4: Mecanismo de auditoría.
// Este servicio es llamado por los demás controladores DESPUÉS
// de confirmar cada operación exitosa. Se diseñó como función
// separada (no middleware) para poder incluir el `entity_id`
// real del registro creado o modificado.
// =============================================================

const { pool } = require('../../config/db');

/**
 * Registra una entrada inmutable en audit_log.
 *
 * @param {object} params
 * @param {number|null} params.userId    - ID del usuario que ejecuta la acción
 * @param {string}      params.action    - Constante de acción, p.ej. 'LOAN_APPROVED'
 * @param {string}      params.entity    - Tabla afectada: 'tools' | 'loans' | 'users'
 * @param {number}      params.entityId  - ID del registro afectado
 * @param {object}      params.detail    - Objeto {before, after} con el snapshot del cambio
 * @param {string}      params.ip        - IP del cliente
 */
async function logAction({ userId, action, entity, entityId, detail, ip }) {
  try {
    await pool.execute(
      `INSERT INTO audit_log (user_id, action, entity, entity_id, detail, ip_address)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId || null, action, entity, entityId || null, JSON.stringify(detail), ip || null]
    );
  } catch (err) {
    // No bloquear la operación principal si falla el log
    console.error('[AUDIT] Error al registrar:', err.message);
  }
}

module.exports = { logAction };
