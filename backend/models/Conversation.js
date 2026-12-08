const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
    },
    title: {
        type: String,
        default: 'New Conversation',
    },
    language: {
        type: String,
        default: 'en',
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
conversationSchema.index({ userId: 1, createdAt: -1 });
conversationSchema.index({ userId: 1, updatedAt: -1 });
conversationSchema.index({ language: 1 });

// Update updatedAt on save
conversationSchema.pre('save', function () {
    this.updatedAt = new Date();
});

module.exports = mongoose.model('Conversation', conversationSchema);