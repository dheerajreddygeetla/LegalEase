/**
 * Enhanced smoke check — syntax-loads every application module,
 * exercises eligibility evaluator, validates resilient AI services,
 * and tests environment resilience without requiring active MongoDB or external API calls.
 * Run via: npm test
 */
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

function walk(dir, acc = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.name === 'node_modules' || entry.name === 'uploads') continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full, acc);
        else if (entry.name.endsWith('.js')) acc.push(full);
    }
    return acc;
}

const files = walk(ROOT);
let failed = 0;

for (const file of files) {
    const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
    if (result.status !== 0) {
        failed += 1;
        console.error(`❌ Syntax error in ${path.relative(ROOT, file)}`);
        console.error(result.stderr || result.stdout);
    }
}

if (failed > 0) {
    console.error(`\n${failed} file(s) failed syntax check.`);
    process.exit(1);
}

// 1. Exercise eligibility evaluator in isolation
const {
    evaluateSchemeEligibility,
} = require('../services/eligibilityService');

const sampleScheme = {
    name: 'PM-KISAN',
    state: 'All India',
    description: 'Income support for farmers',
    eligibility: {
        ageMin: 18,
        isFarmer: true,
        incomeMax: 500000,
        category: ['General', 'SC', 'ST', 'OBC'],
    },
    requiredDocuments: ['Aadhaar'],
};

const eligible = evaluateSchemeEligibility(sampleScheme, {
    age: 35,
    state: 'Maharashtra',
    isFarmer: true,
    income: 120000,
    category: 'General',
});

if (!eligible.isEligible || !Array.isArray(eligible.checks) || eligible.checks.length === 0) {
    console.error('❌ Eligibility evaluator returned unexpected result for a matching profile');
    process.exit(1);
}

const ineligible = evaluateSchemeEligibility(sampleScheme, {
    age: 16,
    state: 'Maharashtra',
    isFarmer: false,
    income: 900000,
    category: 'General',
});

if (ineligible.isEligible) {
    console.error('❌ Eligibility evaluator incorrectly marked a failing profile as eligible');
    process.exit(1);
}

// 2. Validate Resilient AI Legal Response Service
const { generateResponse, summarizeDocument } = require('../services/aiService');

async function testAiFallbacks() {
    const legalResponse = await generateResponse('What is the procedure for cheque bounce notice?');
    if (!legalResponse || typeof legalResponse !== 'string' || !legalResponse.includes('138')) {
        console.error('❌ AI Legal guidance response failed validation');
        process.exit(1);
    }

    const testDoc = `LEASE AGREEMENT
This agreement made on 1st April 2025 between Shri Ramesh Sharma (Lessor) and Shri Suresh Kumar (Lessee).
The monthly rent shall be Rs. 25,000 and security deposit of Rs. 50,000.
Notice period for termination shall be 30 days.`;

    const summaryResponse = await summarizeDocument(testDoc);
    if (!summaryResponse || typeof summaryResponse !== 'string' || !summaryResponse.includes('Document Identity')) {
        console.error('❌ Document summary response failed validation');
        process.exit(1);
    }

    console.log(`✅ Syntax OK (${files.length} files)`);
    console.log('✅ Eligibility evaluator OK');
    console.log('✅ Resilient Legal Guidance & Document Analysis OK');
    console.log('✅ All backend deployment smoke checks passed successfully');
}

testAiFallbacks().catch((err) => {
    console.error('❌ Smoke check error:', err);
    process.exit(1);
});
