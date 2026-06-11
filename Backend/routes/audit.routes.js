// Trazabilidad: solo admin y supervisor consultan el log de auditoría
const router = require('express').Router();
const ctrl   = require('../controllers/audit.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken, authorizeRoles('admin', 'supervisor'));

router.get('/',                  ctrl.getLog);
router.get('/tools/:id/history', ctrl.getToolHistory);

module.exports = router;
