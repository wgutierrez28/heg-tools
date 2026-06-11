// Sección 5.1: técnico solo consulta (GET); admin y supervisor gestionan el catálogo
const router = require('express').Router();
const ctrl   = require('../controllers/tools.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken);   // todos los endpoints requieren autenticación

router.get('/',    ctrl.getAll);
router.get('/:id', ctrl.getOne);

// Solo admin y supervisor pueden modificar el catálogo (Sección 5.1)
router.post('/',    authorizeRoles('admin', 'supervisor'), ctrl.create);
router.put('/:id',  authorizeRoles('admin', 'supervisor'), ctrl.update);
router.delete('/:id', authorizeRoles('admin', 'supervisor'), ctrl.remove);

module.exports = router;
