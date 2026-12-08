const mongoose = require('mongoose');

const schemeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    description: {
        type: String,
        required: true,
    },
    categoryTag: {
        type: String,
        default: 'General Welfare',
    },
    ministry: {
        type: String,
        default: 'Government of India',
    },
    state: {
        type: String,
        default: 'All India',
    },
    isCentralScheme: {
        type: Boolean,
        default: true,
    },
    financialBenefit: {
        type: String,
        default: '',
    },
    helpline: {
        type: String,
        default: '1800-11-0031',
    },
    benefits: [String],
    eligibility: {
        ageMin: Number,
        ageMax: Number,
        incomeMax: Number,
        gender: {
            type: String,
            default: 'All', // 'All', 'Female', 'Male', 'Transgender'
        },
        occupation: [String],
        education: [String],
        category: [String], // SC, ST, OBC, General, EWS
        isFarmer: Boolean,
        isStudent: Boolean,
        isRural: Boolean,
        isDisability: Boolean,
        isBelowPovertyLine: Boolean,
    },
    requiredDocuments: [String],
    applicationProcess: [String],
    officialUrl: String,
    tags: [String],
    lastVerified: {
        type: Date,
        default: Date.now,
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

// Compound and single-field indexes for query optimization
schemeSchema.index({ state: 1, isCentralScheme: 1 });
schemeSchema.index({ categoryTag: 1, state: 1 });
schemeSchema.index({ isCentralScheme: 1, state: 1 });
schemeSchema.index({ 'eligibility.isFarmer': 1 });
schemeSchema.index({ 'eligibility.isStudent': 1 });
schemeSchema.index({ 'eligibility.isBelowPovertyLine': 1 });
schemeSchema.index({ 'eligibility.isDisability': 1 });
schemeSchema.index({ 'eligibility.isRural': 1 });
schemeSchema.index({ 'eligibility.gender': 1 });
schemeSchema.index({ 'eligibility.category': 1 });
schemeSchema.index({ 'eligibility.occupation': 1 });
schemeSchema.index({ tags: 1 });
schemeSchema.index({ name: 'text', description: 'text', categoryTag: 'text', ministry: 'text', tags: 'text' });
schemeSchema.index({ createdAt: -1 });
schemeSchema.index({ updatedAt: -1 });
schemeSchema.index({ lastVerified: -1 });

// Update updatedAt on save
schemeSchema.pre('save', function () {
    this.updatedAt = new Date();
});

module.exports = mongoose.model('Scheme', schemeSchema);