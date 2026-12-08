// server.js
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const Sentry = require('@sentry/node');

// Loads centralized environment configuration
const env = require('./config/env');
const connectDB = require('./config/db');
const { initVectorStore } = require('./services/ragService');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const {
    apiLimiter,
    authLimiter,
    aiLimiter,
    documentLimiter,
    schemeLimiter,
    sensitiveLimiter,
    burstLimiter
} = require('./middleware/rateLimiter');
const { requestId } = require('./middleware/requestId');
const { logRequest, logError } = require('./utils/logger');

// Initialize Sentry for error tracking
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: env.NODE_ENV,
    release: process.env.npm_package_version || '2.7.0',
    tracesSampleRate: env.isProduction ? 0.1 : 1.0,
    profilesSampleRate: env.isProduction ? 0.1 : 1.0,
    integrations: [
      Sentry.httpIntegration(),
      Sentry.expressIntegration({ app: undefined }), // Will be set after app creation
    ],
    beforeSend(event, hint) {
      // Filter out certain errors in development
      if (env.isDevelopment && event.exception) {
        const error = hint.originalException;
        if (error?.code === 'ECONNREFUSED') {
          return null; // Don't send connection refused errors in dev
        }
      }
      return event;
    },
  });
}

console.log(`🔑 Gemini API Key configured: ${!!env.GEMINI_API_KEY}`);
console.log(`🔑 Google Sign-In configured: ${!!env.GOOGLE_CLIENT_ID}`);

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

const app = express();

// Trust reverse proxy hops (Render, Railway, Heroku, Nginx, AWS, Cloudflare)
app.set('trust proxy', 1);

// ---- Security & platform middleware -------------------------------------
app.use(requestId);

// Structured request logging
app.use(logRequest);

// Enhanced Helmet configuration
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: env.HELMET_CSP_ENABLED ? {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
            styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
            fontSrc: ["'self'", 'https://fonts.gstatic.com'],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'", 'https://*.googleapis.com', 'https://*.google.com'],
            frameSrc: ["'none'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            formAction: ["'self'"],
        },
    } : false,
    hsts: {
        maxAge: env.HELMET_HSTS_MAX_AGE,
        includeSubDomains: true,
        preload: true,
    },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    noSniff: true,
    xssFilter: true,
    frameguard: { action: 'deny' },
}));

// Build origin verification set and checker
const allowedOriginsSet = new Set(env.CORS_ORIGINS);

const isOriginPermitted = (origin) => {
    // Server-to-server, curl, mobile apps, or same-origin
    if (!origin) return true;
    if (env.ALLOW_ALL_CORS) return true;
    if (allowedOriginsSet.has(origin)) return true;
    // Localhost / 127.0.0.1 in development or local testing
    if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return true;
    // Cloud hosting preview and deployment domains
    if (/^https:\/\/.*\.vercel\.app$/.test(origin)) return true;
    if (/^https:\/\/.*\.netlify\.app$/.test(origin)) return true;
    if (/^https:\/\/.*\.onrender\.com$/.test(origin)) return true;
    if (/^https:\/\/.*\.railway\.app$/.test(origin)) return true;
    if (/^https:\/\/.*\.pages\.dev$/.test(origin)) return true;
    if (/^https:\/\/.*\.github\.io$/.test(origin)) return true;
    return false;
};

app.use(cors({
    origin: (origin, callback) => {
        if (isOriginPermitted(origin)) {
            return callback(null, true);
        }
        // Quietly disallow disallowed origins without throwing an unhandled Express error
        console.warn(`⚠️ CORS non-whitelisted origin: ${origin}`);
        return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'X-Request-Id'],
    maxAge: 86400, // 24 hours
}));

app.use(compression());
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

// Stricter body parsing limits
app.use(express.json({
    limit: `${env.MAX_JSON_PAYLOAD_MB}mb`,
    strict: true,
}));
app.use(express.urlencoded({
    extended: true,
    limit: `${env.MAX_FORM_PAYLOAD_MB}mb`,
    parameterLimit: 100,
}));

// Strips request keys starting with '$' or containing '.' from body/params/query
app.use((req, res, next) => {
    if (req.body) mongoSanitize.sanitize(req.body);
    if (req.params) mongoSanitize.sanitize(req.params);
    if (req.query) mongoSanitize.sanitize(req.query);
    next();
});

// Baseline rate limit across the whole API
app.use('/api', apiLimiter);

// Burst protection for all API routes
app.use('/api', burstLimiter);

// Root route for convenient browser checks and deployment verification
app.get('/', (req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
        success: true,
        message: 'LegalEase AI Backend API is active and running',
        service: 'LegalEase-Backend',
        version: '2.7.0',
        environment: env.NODE_ENV,
        database: dbStates[mongoose.connection.readyState] || 'unknown',
        healthCheck: '/api/health',
        documentation: 'https://github.com/LegalEase-AI',
        endpoints: {
            auth: '/api/auth',
            users: '/api/users',
            documents: '/api/documents',
            schemes: '/api/schemes',
            chat: '/api/chat',
            support: '/api/support',
        },
        timestamp: new Date().toISOString(),
        requestId: req.requestId,
    });
});

// Health check endpoint with comprehensive diagnostics for zero-error deployment verification
app.get('/api/health', (req, res) => {
    const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    const dbState = dbStates[mongoose.connection.readyState] || 'unknown';
    const isDbConnected = mongoose.connection.readyState === 1;

    res.status(200).json({
        success: true,
        status: isDbConnected ? 'healthy' : 'initializing',
        message: isDbConnected ? 'LegalEase AI API is fully operational' : 'LegalEase AI API is starting up',
        service: 'LegalEase-Backend',
        version: '2.7.0',
        environment: env.NODE_ENV,
        port: env.PORT,
        database: {
            status: dbState,
            connected: isDbConnected,
        },
        ai: {
            configured: !!env.GEMINI_API_KEY,
            model: env.GEMINI_MODEL,
        },
        googleAuth: {
            configured: !!env.GOOGLE_CLIENT_ID,
        },
        system: {
            uptimeSeconds: Math.floor(process.uptime()),
            memoryMb: Math.round(process.memoryUsage().rss / 1024 / 1024),
            nodeVersion: process.version,
        },
        requestId: req.requestId,
        timestamp: new Date().toISOString(),
    });
});

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/documents', require('./routes/documentRoutes'));
app.use('/api/schemes', require('./routes/schemeRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));
app.use('/api/support', require('./routes/supportRoutes'));

// Monitoring Routes (public health, admin metrics)
app.use('/api/monitoring', require('./routes/monitoringRoutes'));

// 404 handler for unmatched routes, then Sentry & centralized error handler
app.use(notFound);
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}
app.use(errorHandler);

// Process-level safety nets
process.on('unhandledRejection', (reason) => {
    logError(new Error('Unhandled Promise Rejection'), { reason: String(reason) });
});

process.on('uncaughtException', (err) => {
    logError(err, { type: 'uncaught_exception' });
    // Give logger time to flush
    setTimeout(() => process.exit(1), 1000);
});

let server;

// Start server listening on PORT immediately so cloud port health checks pass without delay
server = app.listen(env.PORT, () => {
    console.log(`🚀 LegalEase Server listening on port ${env.PORT} [${env.NODE_ENV}]`);

    // Concurrently connect to MongoDB and vector store
    connectDB()
        .then(() => {
            console.log('✅ Database connected. Initializing vector store in background...');
            return initVectorStore();
        })
        .then(() => {
            console.log('✅ Legal vector store initialized.');
        })
        .catch((err) => {
            console.warn('⚠️ Background service initialization warning:', err.message);
        });
});

// Graceful shutdown handling
async function shutdown(signal) {
    console.log(`\n${signal} received. Shutting down gracefully...`);
    const { disconnectDB } = require('./config/db');
    if (server) {
        server.close(async () => {
            console.log('✅ HTTP server closed.');
            await disconnectDB().catch(() => {});
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10000).unref();
    } else {
        process.exit(0);
    }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = app;