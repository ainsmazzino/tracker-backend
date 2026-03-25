const router = require('express').Router();
const ctrl = require('../controllers/itemController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, ctrl.getAll);
router.get('/:itemId/models', authenticate, ctrl.getModelsByItem);
router.post('/', authenticate, ctrl.create);
router.put('/:id', authenticate, authorize('admin', 'manager'), ctrl.update);
router.delete('/:id', authenticate, authorize('admin'), ctrl.remove);

module.exports = router;