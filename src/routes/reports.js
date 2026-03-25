const router = require('express').Router();
const ctrl = require('../controllers/reportController');
const { authenticate } = require('../middleware/auth');

router.post('/generate', authenticate, ctrl.generate);

module.exports = router;