const Form = require('../models/Form.model');
const DataVault = require('../models/DataVault.model');

// Create new form
exports.createForm = async (req, res) => {
  try {
    const { formName, formType, fields } = req.body;

    const form = await Form.create({
      userId: req.user._id,
      formName,
      formType,
      fields: fields || [],
      status: 'draft'
    });

    res.status(201).json({
      message: 'Form created successfully',
      form
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all user forms
exports.getUserForms = async (req, res) => {
  try {
    const { status, formType } = req.query;
    const query = { userId: req.user._id };

    if (status) query.status = status;
    if (formType) query.formType = formType;

    const forms = await Form.find(query).sort({ updatedAt: -1 });

    res.json({ forms });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get single form
exports.getForm = async (req, res) => {
  try {
    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    res.json({ form });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update form field
exports.updateFormField = async (req, res) => {
  try {
    const { fieldId, fieldValue } = req.body;

    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    const fieldIndex = form.fields.findIndex(f => f.fieldId === fieldId);
    if (fieldIndex === -1) {
      return res.status(404).json({ message: 'Field not found' });
    }

    const oldValue = form.fields[fieldIndex].fieldValue;
    form.fields[fieldIndex].fieldValue = fieldValue;
    form.fields[fieldIndex].autoFilled = false;

    // Add to change history
    const fieldChanges = [{
      fieldId,
      oldValue,
      newValue: fieldValue,
      changeType: 'updated'
    }];

    form.addChangeHistory(fieldChanges, req.user._id);
    form.lastModified = new Date();
    
    if (form.status === 'draft') {
      form.status = 'in-progress';
    }

    await form.save();

    res.json({
      message: 'Field updated successfully',
      form
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Auto-fill form from data vault
exports.autoFillForm = async (req, res) => {
  try {
    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    // Get user's data vault
    const dataVault = await DataVault.findOne({ userId: req.user._id })
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault || !dataVault.dataFields.length) {
      return res.status(404).json({ message: 'Data vault is empty' });
    }

    // Match form fields with data vault fields
    const fieldChanges = [];
    form.fields.forEach(field => {
      const matchingField = dataVault.dataFields.find(
        dvField => dvField.fieldName.toLowerCase() === field.fieldName.toLowerCase() ||
                   dvField.metadata?.label?.toLowerCase() === field.fieldName.toLowerCase()
      );

      if (matchingField && !field.fieldValue) {
        const oldValue = field.fieldValue;
        field.fieldValue = matchingField.fieldValue;
        field.autoFilled = true;
        
        fieldChanges.push({
          fieldId: field.fieldId,
          oldValue,
          newValue: matchingField.fieldValue,
          changeType: 'updated'
        });
      }
    });

    if (fieldChanges.length > 0) {
      form.addChangeHistory(fieldChanges, req.user._id);
      form.lastModified = new Date();
      form.status = 'in-progress';
      await form.save();
    }

    res.json({
      message: 'Form auto-filled successfully',
      autoFilledCount: fieldChanges.length,
      form
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Submit form
exports.submitForm = async (req, res) => {
  try {
    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    form.status = 'submitted';
    form.submittedAt = new Date();
    form.lastModified = new Date();

    await form.save();

    res.json({
      message: 'Form submitted successfully',
      form
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get form change history
exports.getFormHistory = async (req, res) => {
  try {
    const form = await Form.findOne({
      _id: req.params.id,
      userId: req.user._id
    }).select('changeHistory version');

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    res.json({
      changeHistory: form.changeHistory,
      currentVersion: form.version
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete form
exports.deleteForm = async (req, res) => {
  try {
    const form = await Form.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    res.json({ message: 'Form deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

