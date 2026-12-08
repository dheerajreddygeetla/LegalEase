const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    filename: {
        type: String,
        required: true,
    },
    fileType: {
        type: String, // e.g., 'pdf', 'docx', 'txt'
        required: true,
    },
    fileUrl: {
        type: String, // path or cloud URL
        default: '',
    },
    extractedText: {
        type: String,
        default: '',
    },
    summary: {
        type: String,
        default: '',
    },
    analysis: {
        type: mongoose.Schema.Types.Mixed, // flexible JSON
    },
    status: {
        type: String,
        enum: ['uploaded', 'processing', 'processed', 'failed'],
        default: 'uploaded',
    },
    createdAt: {
        type: Date,
        default: Date.now,
    },
    updatedAt: {
        type: Date,
        default: Date.now,
    },
});

// Indexes for query optimization
documentSchema.index({ userId: 1, createdAt: -1 });
documentSchema.index({ userId: 1, status: 1 });
documentSchema.index({ fileType: 1 });
documentSchema.index({ status: 1 });
documentSchema.index({ createdAt: -1 });
documentSchema.index({ updatedAt: -1 });

// Update updatedAt on save
documentSchema.pre('save', function () {
    this.updatedAt = new Date();
});

module.exports = mongoose.model('Document', documentSchema);