const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const ctrl = require('../controllers/transactionController');
const { authenticate, authorize } = require('../middleware/auth');

// Multer config for PDF uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../../uploads')),
  filename: (req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`)
});
const upload = multer({
  storage,
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') cb(null, true);
    else cb(new Error('Only PDF files are allowed'), false);
  },
  limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

router.get('/', authenticate, ctrl.getAll);
router.post('/', authenticate, ctrl.create);
router.post('/:transactionId/attachments', authenticate, upload.array('files', 10), ctrl.uploadAttachments);
router.put('/:id', authenticate, authorize('admin', 'manager'), ctrl.update);
router.delete('/:id', authenticate, authorize('admin'), ctrl.remove);

module.exports = router;