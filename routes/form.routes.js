const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/auth.middleware');
const { body } = require('express-validator');
const validate = require('../middlewares/validation.middleware');
const formController = require('../controllers/form.controller');

// All routes require authentication
router.use(authenticate);

// Validation rules
const createFormValidation = [
  body('formName').trim().notEmpty().withMessage('Form name is required'),
  body('formType').trim().notEmpty().withMessage('Form type is required')
];

const updateFieldValidation = [
  body('fieldId').notEmpty().withMessage('Field ID is required'),
  body('fieldValue').notEmpty().withMessage('Field value is required')
];

// Routes
router.post('/', createFormValidation, validate, formController.createForm);
router.get('/', formController.getUserForms);
router.get('/:id', formController.getForm);
router.put('/:id/field', updateFieldValidation, validate, formController.updateFormField);
router.post('/:id/autofill', formController.autoFillForm);
router.post('/:id/submit', formController.submitForm);
router.get('/:id/history', formController.getFormHistory);
router.delete('/:id', formController.deleteForm);

module.exports = router;

