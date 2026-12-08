const crypto = require('crypto');

// Centralized environment configuration with resilient validation.
// In cloud deployment, environment variables may be injected during runtime
// rather than build time. Safe fallbacks prevent abrupt container exit.

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProduction = NODE_ENV === 'production';
const isDevelopment = !isProduction;

function readList(name, fallback = []) {
    const raw = process.env[name];
    if (!raw) return fallback;
    return raw.split(',').map((v) => v.trim()).filter(Boolean);
}

// Generate runtime secret if none provided to prevent deployment crash
let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.trim().length < 16) {
    if (isProduction) {
        console.warn('⚠️ JWT_SECRET is missing or under 16 characters. Generating a secure runtime secret for this session.');
    } else {
        console.info('ℹ️ JWT_SECRET not configured. Using generated secure development secret.');
    }
    jwtSecret = jwtSecret && jwtSecret.trim().length >= 16 
        ? jwtSecret 
        : crypto.randomBytes(32).toString('hex');
}

// Database URI fallback
const mongodbUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/legalease';
if (!process.env.MONGODB_URI) {
    console.warn('⚠️ MONGODB_URI not set in environment. Defaulting to local: mongodb://127.0.0.1:27017/legalease');
}

// Collect CORS origins from CORS_ORIGINS and FRONTEND_URL
const configuredOrigins = readList('CORS_ORIGINS', []);
if (process.env.FRONTEND_URL) {
    configuredOrigins.push(process.env.FRONTEND_URL.trim());
}

const defaultOrigins = [
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:4173',
    'http://127.0.0.1:4173',
];

const mergedOrigins = Array.from(new Set([...configuredOrigins, ...defaultOrigins]));

module.exports = {
    NODE_ENV,
    isProduction,
    isDevelopment,
    PORT: Number(process.env.PORT) || 5000,

    MONGODB_URI: mongodbUri,
    JWT_SECRET: jwtSecret,
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '30d',

    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',

    // Allowed frontend origins for CORS
    CORS_ORIGINS: mergedOrigins,
    ALLOW_ALL_CORS: process.env.CORS_ORIGINS === '*' || process.env.ALLOW_ALL_CORS === 'true',

    MAX_UPLOAD_MB: Number(process.env.MAX_UPLOAD_MB) || 10,

    RATE_LIMIT_WINDOW_MS: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
    RATE_LIMIT_MAX: Number(process.env.RATE_LIMIT_MAX) || 200,
    AUTH_RATE_LIMIT_MAX: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
    CHAT_RATE_LIMIT_MAX: Number(process.env.CHAT_RATE_LIMIT_MAX) || 15,
    DOCUMENT_RATE_LIMIT_MAX: Number(process.env.DOCUMENT_RATE_LIMIT_MAX) || 5,
    SCHEME_RATE_LIMIT_MAX: Number(process.env.SCHEME_RATE_LIMIT_MAX) || 30,

    // Security headers
    HELMET_CSP_ENABLED: process.env.HELMET_CSP_ENABLED !== 'false',
    HELMET_HSTS_MAX_AGE: Number(process.env.HELMET_HSTS_MAX_AGE) || 31536000,

    // Request body limits
    MAX_JSON_PAYLOAD_MB: Number(process.env.MAX_JSON_PAYLOAD_MB) || 1,
    MAX_FORM_PAYLOAD_MB: Number(process.env.MAX_FORM_PAYLOAD_MB) || 10,
};

