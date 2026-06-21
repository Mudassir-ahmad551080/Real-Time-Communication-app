const mongoose = require('mongoose')

const fileSchema = new mongoose.Schema({
  roomId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Room',
    required: true
  },
  filename: {
    type: String,
    required: true
  },
  originalName: {
    type: String,
    required: true
  },
  mimetype: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true,
    max: [10 * 1024 * 1024, 'File size cannot exceed 10MB']
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    enum: ['document', 'image', 'video', 'audio', 'other'],
    default: 'other'
  }
}, {
  timestamps: true
})

fileSchema.statics.getFileCategories = function() {
  return ['document', 'image', 'video', 'audio', 'other']
}

fileSchema.methods.getCategory = function() {
  const mimeTypes = {
    'image': /^image\//,
    'video': /^video\//,
    'audio': /^audio\//,
    'document': /^(application\/(pdf|msword|vnd\.|octet-stream)|text\/)/
  }

  for (const [category, pattern] of Object.entries(mimeTypes)) {
    if (pattern.test(this.mimetype)) {
      return category
    }
  }
  return 'other'
}

module.exports = mongoose.model('File', fileSchema)