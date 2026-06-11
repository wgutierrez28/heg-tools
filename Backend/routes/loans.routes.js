// Sección 5.3: Flujo  técnico solicita → supervisor aprueba → técnico devuelve
const router = require('express').Router();
const ctrl   = require('../controllers/loans.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken);

router.get('/dashboard', ctrl.getDashboardStats);          // todos los roles
router.get('/',          ctrl.getAll);
router.get('/:id',       ctrl.getOne);

router.post('/',         authorizeRoles('tecnico'),                    ctrl.request);       // técnico solicita
router.patch('/:id/status', authorizeRoles('admin', 'supervisor'),     ctrl.updateStatus);  // supervisor aprueba/rechaza
router.patch('/:id/return', authorizeRoles('admin', 'supervisor', 'tecnico'), ctrl.returnLoan); // registra devolución

module.exports = router;
