const mongoose = require('mongoose');

const formFieldSchema = new mongoose.Schema({
  fieldId: {
    type: String,
    required: true
  },
  fieldName: {
    type: String,
    required: true
  },
  fieldType: {
    type: String,
    required: true,
    enum: ['text', 'email', 'phone', 'address', 'date', 'number', 'select', 'textarea', 'file', 'checkbox', 'radio']
  },
  fieldValue: {
    type: mongoose.Schema.Types.Mixed,
    default: null
  },
  isRequired: {
    type: Boolean,
    default: false
  },
  validation: {
    pattern: String,
    minLength: Number,
    maxLength: Number,
    min: Number,
    max: Number
  },
  aiExplanation: {
    type: String,
    default: null
  },
  autoFilled: {
    type: Boolean,
    default: false
  },
  errorPrediction: {
    hasError: {
      type: Boolean,
      default: false
    },
    errorMessage: String,
    confidence: Number
  }
}, { _id: true });

const formSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  formName: {
    type: String,
    required: true,
    trim: true
  },
  formType: {
    type: String,
    required: true
  },
  fields: [formFieldSchema],
  status: {
    type: String,
    enum: ['draft', 'in-progress', 'completed', 'submitted'],
    default: 'draft'
  },
  version: {
    type: Number,
    default: 1
  },
  changeHistory: [{
    changedAt: {
      type: Date,
      default: Date.now
    },
    changedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    fieldChanges: [{
      fieldId: String,
      oldValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed,
      changeType: {
        type: String,
        enum: ['created', 'updated', 'deleted']
      }
    }],
    version: Number
  }],
  ocrDocuments: [{
    documentType: String,
    documentPath: String,
    uploadedAt: {
      type: Date,
      default: Date.now
    },
    verified: {
      type: Boolean,
      default: false
    },
    verificationResult: mongoose.Schema.Types.Mixed
  }],
  submittedAt: Date,
  lastModified: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Indexes
formSchema.index({ userId: 1, status: 1 });
formSchema.index({ userId: 1, formType: 1 });

// Method to add change to history
formSchema.methods.addChangeHistory = function(fieldChanges, changedBy) {
  this.changeHistory.push({
    changedAt: new Date(),
    changedBy: changedBy,
    fieldChanges: fieldChanges,
    version: this.version
  });
  this.version += 1;
  this.lastModified = new Date();
};

module.exports = mongoose.model('Form', formSchema);

