// =============================================================
// config/db.js — pool de conexiones a MySQL
// Se usa mysql2/promise para tener async/await limpio en todos
// los servicios. El pool evita abrir una conexión nueva por
// cada request, crítico para el rendimiento en microservicios.
// =============================================================

const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host:               process.env.DB_HOST     || 'localhost',
  port:               parseInt(process.env.DB_PORT) || 3306,
  user:               process.env.MYSQL_USER,
  password:           process.env.MYSQL_PASSWORD,
  database:           process.env.MYSQL_DATABASE,
  waitForConnections: true,
  connectionLimit:    10,
  queueLimit:         0,
  timezone:           '+00:00',   // almacenar en UTC, mostrar en frontend según locale
});

// Verifica la conexión al arrancar el servidor (llamado desde server.js)
async function testConnection() {
  try {
    const conn = await pool.getConnection();
    console.log('[DB] Conexión a MySQL establecida');
    conn.release();
  } catch (err) {
    console.error('[DB] No se pudo conectar a MySQL:', err.message);
    process.exit(1);   // sin DB el servicio no puede operar
  }
}

module.exports = { pool, testConnection };
