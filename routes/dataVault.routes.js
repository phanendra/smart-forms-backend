const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/auth.middleware');
const { body } = require('express-validator');
const validate = require('../middlewares/validation.middleware');
const dataVaultController = require('../controllers/dataVault.controller');

// All routes require authentication
router.use(authenticate);

// Validation rules
const fieldValidation = [
  body('fieldName').trim().notEmpty().withMessage('Field name is required'),
  body('fieldValue').notEmpty().withMessage('Field value is required')
];

// Routes
router.get('/', dataVaultController.getDataVault);
router.post('/field', fieldValidation, validate, dataVaultController.updateDataField);
router.post('/fields/bulk', dataVaultController.bulkUpdateFields);
router.delete('/field/:fieldName', dataVaultController.deleteDataField);
router.get('/history', dataVaultController.getChangeHistory);

module.exports = router;

