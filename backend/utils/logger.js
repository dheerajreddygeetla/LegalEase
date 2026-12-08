// utils/logger.js
// Structured logging with Pino for production observability

const pino = require('pino');

// Determine if we're in development
const isDevelopment = process.env.NODE_ENV !== 'production';

// Configure Pino logger
const logger = pino({
  level: process.env.LOG_LEVEL || (isDevelopment ? 'debug' : 'info'),
  transport: isDevelopment
    ? {
        target: 'pino-pretty',
        options: {
          colorize: true,
          translateTime: 'SYS:standard',
          ignore: 'pid,hostname',
          singleLine: false,
        },
      }
    : undefined,
  formatters: {
    level: (label) => {
      return { level: label.toUpperCase() };
    },
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  base: {
    service: 'legalease-backend',
    version: process.env.npm_package_version || '2.7.0',
    environment: process.env.NODE_ENV || 'development',
  },
});

// Create child loggers for different modules
function createModuleLogger(moduleName) {
  return logger.child({ module: moduleName });
}

// Request logging helper
function logRequest(req, res, next) {
  const start = process.hrtime.bigint();
  const requestLogger = logger.child({
    requestId: req.requestId,
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  requestLogger.info({ type: 'request_start' }, 'Incoming request');

  res.on('finish', () => {
    const durationNs = process.hrtime.bigint() - start;
    const durationMs = Number(durationNs) / 1_000_000;

    const logData = {
      type: 'request_complete',
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
      contentLength: res.get('content-length') || 0,
    };

    if (res.statusCode >= 500) {
      requestLogger.error(logData, 'Request completed with server error');
    } else if (res.statusCode >= 400) {
      requestLogger.warn(logData, 'Request completed with client error');
    } else {
      requestLogger.info(logData, 'Request completed successfully');
    }
  });

  next();
}

// Error logging helper
function logError(error, context = {}) {
  logger.error({
    err: {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
    },
    ...context,
  }, error.message || 'Application error');
}

// Performance logging helper
function logPerformance(operation, durationMs, metadata = {}) {
  logger.info({
    type: 'performance',
    operation,
    durationMs: Math.round(durationMs * 100) / 100,
    ...metadata,
  }, `Performance: ${operation} took ${durationMs.toFixed(2)}ms`);
}

// Business event logging
function logBusinessEvent(event, metadata = {}) {
  logger.info({
    type: 'business_event',
    event,
    ...metadata,
  }, `Business event: ${event}`);
}

// Security event logging
function logSecurityEvent(event, metadata = {}) {
  logger.warn({
    type: 'security_event',
    event,
    ...metadata,
  }, `Security event: ${event}`);
}

// Database operation logging
function logDbOperation(operation, collection, durationMs, metadata = {}) {
  logger.debug({
    type: 'db_operation',
    operation,
    collection,
    durationMs: Math.round(durationMs * 100) / 100,
    ...metadata,
  }, `DB ${operation} on ${collection}`);
}

// AI/API call logging
function logAiCall(model, operation, durationMs, success, metadata = {}) {
  const level = success ? 'info' : 'warn';
  logger[level]({
    type: 'ai_call',
    model,
    operation,
    durationMs: Math.round(durationMs * 100) / 100,
    success,
    ...metadata,
  }, `AI ${operation} with ${model} ${success ? 'succeeded' : 'failed'}`);
}

module.exports = {
  logger,
  createModuleLogger,
  logRequest,
  logError,
  logPerformance,
  logBusinessEvent,
  logSecurityEvent,
  logDbOperation,
  logAiCall,
};