// Solo el administrador gestiona usuarios (Sección 5.1)
const router = require('express').Router();
const ctrl   = require('../controllers/users.controller');
const { verifyToken, authorizeRoles } = require('../middlewares/auth.middleware');

router.use(verifyToken, authorizeRoles('admin'));

router.get('/',    ctrl.getAll);
router.get('/:id', ctrl.getOne);
router.post('/',   ctrl.create);
router.put('/:id', ctrl.update);

module.exports = router;
