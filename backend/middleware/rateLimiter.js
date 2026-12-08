// middleware/rateLimiter.js
const rateLimit = require('express-rate-limit');
const env = require('../config/env');

const jsonHandler = (req, res, next, options) => {
    res.status(options.statusCode).json({
        success: false,
        message: options.message || 'Too many requests, please try again later.',
        retryAfter: Math.ceil(options.windowMs / 1000),
    });
};

// Key generator that uses user ID when authenticated, otherwise IP
const keyGenerator = (req) => {
    if (req.user && req.user.id) {
        return `user:${req.user.id}`;
    }
    return req.ip || req.connection.remoteAddress || 'unknown';
};

// General API-wide limiter: cheap safety net against abuse/scraping.
const apiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Too many requests from this IP, please try again later.',
});

// Tighter limiter for auth endpoints to slow down credential stuffing /
// brute-force attempts against login and registration.
const authLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.AUTH_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Too many authentication attempts. Please wait a while before trying again.',
    skipSuccessfulRequests: true,
});

// AI-backed endpoints (chat, document analysis) are the most expensive
// calls in the system (external Gemini API cost + latency), so they get
// their own, stricter budget per IP.
const aiLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.CHAT_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'You are sending requests too quickly. Please slow down and try again shortly.',
});

// Document upload/analysis limiter - very restrictive due to processing cost
const documentLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.DOCUMENT_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Document processing limit reached. Please wait before uploading more files.',
});

// Scheme recommendation/check limiter
const schemeLimiter = rateLimit({
    windowMs: env.RATE_LIMIT_WINDOW_MS,
    max: env.SCHEME_RATE_LIMIT_MAX,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Scheme recommendation limit reached. Please try again later.',
});

// Strict limiter for password reset / sensitive operations
const sensitiveLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Too many sensitive operations. Please try again in an hour.',
});

// Burst protection - very short window for rapid requests
const burstLimiter = rateLimit({
    windowMs: 1000, // 1 second
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    handler: jsonHandler,
    keyGenerator,
    message: 'Too many requests per second. Please slow down.',
});

module.exports = {
    apiLimiter,
    authLimiter,
    aiLimiter,
    documentLimiter,
    schemeLimiter,
    sensitiveLimiter,
    burstLimiter,
};
