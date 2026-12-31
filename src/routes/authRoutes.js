const { Router } = require('express');
const auth = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = Router();

router.post('/register', auth.register);
router.post('/login', auth.login);
router.get('/me', authMiddleware, auth.me);

module.exports = router;
