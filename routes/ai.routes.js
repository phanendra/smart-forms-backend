const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/auth.middleware');
const { uploadSingle } = require('../middlewares/upload.middleware');
const aiController = require('../controllers/ai.controller');

// All routes require authentication
router.use(authenticate);

// Routes
router.post('/explain-field', aiController.explainField);
router.post('/verify-document', uploadSingle, aiController.verifyDocument);
router.post('/predict-errors/:formId', aiController.predictErrors);
router.post('/smart-autofill/:formId', aiController.smartAutoFill);

module.exports = router;

