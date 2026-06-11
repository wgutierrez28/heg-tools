// =============================================================
// middlewares/auth.middleware.js
// Sección 5.1: Los tres actores tienen permisos diferenciados.
// Este middleware centraliza dos responsabilidades:
//   1. verifyToken  — valida que el JWT sea auténtico y vigente
//   2. authorizeRoles — restringe endpoints según rol del usuario
// Se aplica en cada router antes del controlador específico.
// =============================================================

const jwt = require('jsonwebtoken');

/**
 * Extrae y verifica el token Bearer del header Authorization.
 * Adjunta el payload decodificado en req.user para los controladores.
 */
function verifyToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token      = authHeader && authHeader.split(' ')[1]; // "Bearer <token>"

  if (!token) {
    return res.status(401).json({ error: 'Token requerido' });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: 'Token inválido o expirado' });
  }
}

/**
 * Fábrica de middleware de autorización por rol.
 * Uso: router.get('/admin-only', verifyToken, authorizeRoles('admin'), handler)
 * Sección 5.1: admin puede todo; supervisor aprueba préstamos; técnico solicita.
 */
function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Acceso denegado para este rol' });
    }
    next();
  };
}

module.exports = { verifyToken, authorizeRoles };
