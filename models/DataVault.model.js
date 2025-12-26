const mongoose = require('mongoose');

const dataFieldSchema = new mongoose.Schema({
  fieldName: {
    type: String,
    required: true,
    trim: true
  },
  fieldValue: {
    type: mongoose.Schema.Types.Mixed,
    required: true
  },
  fieldType: {
    type: String,
    enum: ['text', 'email', 'phone', 'address', 'date', 'number', 'file', 'other'],
    default: 'text'
  },
  isSensitive: {
    type: Boolean,
    default: false
  },
  metadata: {
    label: String,
    description: String,
    category: String
  }
}, { _id: true });

const dataVaultSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  dataFields: [dataFieldSchema],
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
    changes: [{
      fieldName: String,
      oldValue: mongoose.Schema.Types.Mixed,
      newValue: mongoose.Schema.Types.Mixed,
      changeType: {
        type: String,
        enum: ['created', 'updated', 'deleted']
      }
    }],
    version: Number
  }],
  encryptionKey: {
    type: String,
    select: false
  },
  lastModified: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient queries
dataVaultSchema.index({ userId: 1, version: 1 });

// Method to add change to history
dataVaultSchema.methods.addChangeHistory = function(changes, changedBy) {
  this.changeHistory.push({
    changedAt: new Date(),
    changedBy: changedBy,
    changes: changes,
    version: this.version
  });
  this.version += 1;
  this.lastModified = new Date();
};

module.exports = mongoose.model('DataVault', dataVaultSchema);

