const router = require('express').Router();
const { login, me } = require('../controllers/auth.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.post('/login', login);
router.get('/me', verifyToken, me);   // refresca los datos del usuario al recargar el frontend

module.exports = router;
