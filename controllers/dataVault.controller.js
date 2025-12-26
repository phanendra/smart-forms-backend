const DataVault = require('../models/DataVault.model');

// Get user's data vault
exports.getDataVault = async (req, res) => {
  try {
    let dataVault = await DataVault.findOne({ userId: req.user._id })
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault) {
      // Create empty vault if doesn't exist
      dataVault = await DataVault.create({
        userId: req.user._id,
        dataFields: []
      });
    }

    res.json({ dataVault });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Add or update data field
exports.updateDataField = async (req, res) => {
  try {
    const { fieldName, fieldValue, fieldType, isSensitive, metadata } = req.body;

    let dataVault = await DataVault.findOne({ userId: req.user._id })
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault) {
      dataVault = await DataVault.create({
        userId: req.user._id,
        dataFields: []
      });
    }

    // Find existing field
    const existingFieldIndex = dataVault.dataFields.findIndex(
      field => field.fieldName === fieldName
    );

    const changes = [];
    let changeType = 'updated';

    if (existingFieldIndex !== -1) {
      // Update existing field
      const oldValue = dataVault.dataFields[existingFieldIndex].fieldValue;
      changes.push({
        fieldName,
        oldValue,
        newValue: fieldValue,
        changeType: 'updated'
      });
      
      dataVault.dataFields[existingFieldIndex] = {
        fieldName,
        fieldValue,
        fieldType: fieldType || dataVault.dataFields[existingFieldIndex].fieldType,
        isSensitive: isSensitive !== undefined ? isSensitive : dataVault.dataFields[existingFieldIndex].isSensitive,
        metadata: metadata || dataVault.dataFields[existingFieldIndex].metadata
      };
    } else {
      // Create new field
      changes.push({
        fieldName,
        oldValue: null,
        newValue: fieldValue,
        changeType: 'created'
      });
      changeType = 'created';
      
      dataVault.dataFields.push({
        fieldName,
        fieldValue,
        fieldType: fieldType || 'text',
        isSensitive: isSensitive || false,
        metadata: metadata || {}
      });
    }

    // Add to change history
    dataVault.addChangeHistory(changes, req.user._id);
    
    await dataVault.save();

    res.json({
      message: `Field ${changeType} successfully`,
      dataVault
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete data field
exports.deleteDataField = async (req, res) => {
  try {
    const { fieldName } = req.params;

    const dataVault = await DataVault.findOne({ userId: req.user._id })
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault) {
      return res.status(404).json({ message: 'Data vault not found' });
    }

    const fieldIndex = dataVault.dataFields.findIndex(
      field => field.fieldName === fieldName
    );

    if (fieldIndex === -1) {
      return res.status(404).json({ message: 'Field not found' });
    }

    const deletedField = dataVault.dataFields[fieldIndex];
    const changes = [{
      fieldName,
      oldValue: deletedField.fieldValue,
      newValue: null,
      changeType: 'deleted'
    }];

    dataVault.dataFields.splice(fieldIndex, 1);
    dataVault.addChangeHistory(changes, req.user._id);
    
    await dataVault.save();

    res.json({ message: 'Field deleted successfully', dataVault });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get change history
exports.getChangeHistory = async (req, res) => {
  try {
    const dataVault = await DataVault.findOne({ userId: req.user._id })
      .select('changeHistory version')
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault) {
      return res.status(404).json({ message: 'Data vault not found' });
    }

    res.json({
      changeHistory: dataVault.changeHistory,
      currentVersion: dataVault.version
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Bulk update data fields
exports.bulkUpdateFields = async (req, res) => {
  try {
    const { fields } = req.body; // Array of {fieldName, fieldValue, fieldType, isSensitive, metadata}

    let dataVault = await DataVault.findOne({ userId: req.user._id })
      .sort({ version: -1 })
      .limit(1);

    if (!dataVault) {
      dataVault = await DataVault.create({
        userId: req.user._id,
        dataFields: []
      });
    }

    const changes = [];

    fields.forEach(field => {
      const existingFieldIndex = dataVault.dataFields.findIndex(
        f => f.fieldName === field.fieldName
      );

      if (existingFieldIndex !== -1) {
        const oldValue = dataVault.dataFields[existingFieldIndex].fieldValue;
        changes.push({
          fieldName: field.fieldName,
          oldValue,
          newValue: field.fieldValue,
          changeType: 'updated'
        });
        
        dataVault.dataFields[existingFieldIndex] = {
          fieldName: field.fieldName,
          fieldValue: field.fieldValue,
          fieldType: field.fieldType || dataVault.dataFields[existingFieldIndex].fieldType,
          isSensitive: field.isSensitive !== undefined ? field.isSensitive : dataVault.dataFields[existingFieldIndex].isSensitive,
          metadata: field.metadata || dataVault.dataFields[existingFieldIndex].metadata
        };
      } else {
        changes.push({
          fieldName: field.fieldName,
          oldValue: null,
          newValue: field.fieldValue,
          changeType: 'created'
        });
        
        dataVault.dataFields.push({
          fieldName: field.fieldName,
          fieldValue: field.fieldValue,
          fieldType: field.fieldType || 'text',
          isSensitive: field.isSensitive || false,
          metadata: field.metadata || {}
        });
      }
    });

    if (changes.length > 0) {
      dataVault.addChangeHistory(changes, req.user._id);
      await dataVault.save();
    }

    res.json({
      message: 'Fields updated successfully',
      dataVault
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

