const axios = require('axios');
const aiConfig = require('../config/ai.config');
const Form = require('../models/Form.model');

// Get AI explanation for a field
exports.explainField = async (req, res) => {
  try {
    const { fieldName, fieldType, fieldValue } = req.body;

    // Call Python AI service
    const response = await axios.post(
      `${aiConfig.pythonServiceURL}${aiConfig.endpoints.nlpExplanation}`,
      {
        fieldName,
        fieldType,
        fieldValue
      },
      { timeout: aiConfig.timeout }
    );

    res.json({
      explanation: response.data.explanation,
      suggestions: response.data.suggestions || []
    });
  } catch (error) {
    console.error('AI Service Error:', error.message);
    // Fallback response if AI service is unavailable
    res.json({
      explanation: `This field is for ${fieldName}. Please enter the appropriate information.`,
      suggestions: [],
      error: 'AI service temporarily unavailable'
    });
  }
};

// Verify document using OCR
exports.verifyDocument = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No document provided' });
    }

    // Call Python OCR service
    const FormData = require('form-data');
    const fs = require('fs');
    const formData = new FormData();
    formData.append('document', fs.createReadStream(req.file.path));

    const response = await axios.post(
      `${aiConfig.pythonServiceURL}${aiConfig.endpoints.ocrVerification}`,
      formData,
      {
        headers: formData.getHeaders(),
        timeout: aiConfig.timeout
      }
    );

    // Clean up uploaded file
    fs.unlinkSync(req.file.path);

    res.json({
      verified: response.data.verified,
      extractedData: response.data.extractedData,
      confidence: response.data.confidence
    });
  } catch (error) {
    console.error('OCR Service Error:', error.message);
    
    // Clean up uploaded file on error
    if (req.file && req.file.path) {
      const fs = require('fs');
      try {
        fs.unlinkSync(req.file.path);
      } catch (e) {}
    }

    res.status(500).json({
      message: 'Document verification failed',
      error: error.message
    });
  }
};

// Predict errors in form
exports.predictErrors = async (req, res) => {
  try {
    const { formId } = req.params;
    
    const form = await Form.findOne({
      _id: formId,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    // Call Python ML service
    const response = await axios.post(
      `${aiConfig.pythonServiceURL}${aiConfig.endpoints.errorPrediction}`,
      {
        fields: form.fields.map(f => ({
          fieldId: f.fieldId,
          fieldName: f.fieldName,
          fieldType: f.fieldType,
          fieldValue: f.fieldValue,
          validation: f.validation
        }))
      },
      { timeout: aiConfig.timeout }
    );

    // Update form fields with error predictions
    form.fields.forEach(field => {
      const prediction = response.data.predictions?.find(
        p => p.fieldId === field.fieldId
      );
      
      if (prediction) {
        field.errorPrediction = {
          hasError: prediction.hasError,
          errorMessage: prediction.errorMessage,
          confidence: prediction.confidence
        };
      }
    });

    await form.save();

    res.json({
      predictions: response.data.predictions,
      form
    });
  } catch (error) {
    console.error('ML Service Error:', error.message);
    res.json({
      predictions: [],
      error: 'Error prediction service temporarily unavailable'
    });
  }
};

// Smart auto-fill with AI
exports.smartAutoFill = async (req, res) => {
  try {
    const { formId } = req.params;
    
    const form = await Form.findOne({
      _id: formId,
      userId: req.user._id
    });

    if (!form) {
      return res.status(404).json({ message: 'Form not found' });
    }

    // Call Python AI auto-fill service
    const response = await axios.post(
      `${aiConfig.pythonServiceURL}${aiConfig.endpoints.autoFill}`,
      {
        formFields: form.fields.map(f => ({
          fieldId: f.fieldId,
          fieldName: f.fieldName,
          fieldType: f.fieldType,
          fieldValue: f.fieldValue
        }))
      },
      { timeout: aiConfig.timeout }
    );

    // Update form with AI suggestions
    const fieldChanges = [];
    form.fields.forEach(field => {
      const suggestion = response.data.suggestions?.find(
        s => s.fieldId === field.fieldId
      );
      
      if (suggestion && suggestion.value) {
        const oldValue = field.fieldValue;
        field.fieldValue = suggestion.value;
        field.autoFilled = true;
        
        fieldChanges.push({
          fieldId: field.fieldId,
          oldValue,
          newValue: suggestion.value,
          changeType: 'updated'
        });
      }
    });

    if (fieldChanges.length > 0) {
      form.addChangeHistory(fieldChanges, req.user._id);
      form.status = 'in-progress';
      await form.save();
    }

    res.json({
      message: 'Smart auto-fill completed',
      suggestions: response.data.suggestions,
      autoFilledCount: fieldChanges.length,
      form
    });
  } catch (error) {
    console.error('AI Auto-fill Service Error:', error.message);
    res.status(500).json({
      message: 'Smart auto-fill failed',
      error: error.message
    });
  }
};

