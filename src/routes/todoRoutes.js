const { Router } = require('express');
const todos = require('../controllers/todoController');
const authMiddleware = require('../middlewares/authMiddleware');

const router = Router();

// Tất cả API bên dưới đều cần đăng nhập
router.use(authMiddleware);

router.get('/', todos.list);
router.post('/', todos.create);
router.get('/:id', todos.getOne);
router.patch('/:id', todos.update);
router.delete('/:id', todos.remove);

module.exports = router;
