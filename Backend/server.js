// =============================================================
// server.js — punto de entrada del backend
// Sección 5.3: Arquitectura de microservicios desacoplados.
// Cada dominio (tools, loans, users, audit) tiene su propio
// router montado bajo /api/<dominio>, lo que permite escalar
// o extraer cada servicio de forma independiente.
// =============================================================

require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const { testConnection } = require('./config/db');

const authRoutes  = require('./routes/auth.routes');
const toolRoutes  = require('./routes/tools.routes');
const loanRoutes  = require('./routes/loans.routes');
const userRoutes  = require('./routes/users.routes');
const auditRoutes = require('./routes/audit.routes');

const app  = express();
const PORT = process.env.BACKEND_PORT || 4000;

// CORS permisivo en desarrollo; en producción restringir al dominio del frontend
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || '*' }));
app.use(express.json());

// Healthcheck sin autenticación (para Docker y monitoreo)
app.get('/health', (_req, res) => res.json({ status: 'ok' }));

// Rutas de la API REST — cada prefijo corresponde a un microservicio
app.use('/api/auth',  authRoutes);
app.use('/api/tools', toolRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/users', userRoutes);
app.use('/api/audit', auditRoutes);

// Manejador global de errores — evita que stack traces lleguen al cliente
app.use((err, _req, res, _next) => {
  console.error('[ERROR]', err.message);
  const status = err.status || 500;
  res.status(status).json({ error: err.message || 'Error interno del servidor' });
});

(async () => {
  await testConnection();   // falla rápido si la DB no está disponible
  app.listen(PORT, () => console.log(`Backend HEG escuchando en puerto ${PORT}`));
})();
