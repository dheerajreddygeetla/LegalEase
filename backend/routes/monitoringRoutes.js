// routes/monitoringRoutes.js
// Monitoring and observability endpoints

const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const os = require('os');
const process = require('process');
const { protect, authorize } = require('../middleware/auth');
const { sensitiveLimiter } = require('../middleware/rateLimiter');
const { logBusinessEvent } = require('../utils/logger');

// Health check with detailed metrics (public)
router.get('/health', async (req, res) => {
  const start = process.hrtime.bigint();

  const dbStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const dbState = dbStates[mongoose.connection.readyState] || 'unknown';
  const isDbConnected = mongoose.connection.readyState === 1;

  // Get memory usage
  const memUsage = process.memoryUsage();

  // Get CPU usage
  const cpuUsage = process.cpuUsage();

  // Get uptime
  const uptime = process.uptime();

  // Get load average
  const loadAvg = os.loadavg();

  // Get free memory
  const freeMem = os.freemem();
  const totalMem = os.totalmem();
  const memUsagePercent = ((totalMem - freeMem) / totalMem) * 100;

  const durationNs = process.hrtime.bigint() - start;
  const durationMs = Number(durationNs) / 1_000_000;

  res.status(200).json({
    success: true,
    status: isDbConnected ? 'healthy' : 'degraded',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(uptime),
    version: process.env.npm_package_version || '2.7.0',
    environment: process.env.NODE_ENV || 'development',
    requestId: req.requestId,
    responseTimeMs: Math.round(durationMs * 100) / 100,
    checks: {
      database: {
        status: dbState,
        connected: isDbConnected,
        readyState: mongoose.connection.readyState,
      },
      memory: {
        rss: Math.round(memUsage.rss / 1024 / 1024),
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
        external: Math.round(memUsage.external / 1024 / 1024),
        systemUsagePercent: Math.round(memUsagePercent * 100) / 100,
      },
      cpu: {
        user: cpuUsage.user,
        system: cpuUsage.system,
        loadAvg1m: loadAvg[0],
        loadAvg5m: loadAvg[1],
        loadAvg15m: loadAvg[2],
      },
      system: {
        platform: os.platform(),
        arch: os.arch(),
        nodeVersion: process.version,
        cpus: os.cpus().length,
      },
    },
  });
});

// Detailed metrics endpoint (admin only)
router.get('/metrics', protect, authorize('admin'), sensitiveLimiter, async (req, res) => {
  const start = process.hrtime.bigint();

  try {
    // Get database stats
    const dbStats = await mongoose.connection.db.stats();

    // Get collection stats
    const collections = await mongoose.connection.db.listCollections().toArray();
    const collectionStats = {};

    for (const coll of collections) {
      try {
        const stats = await mongoose.connection.db.collection(coll.name).stats();
        collectionStats[coll.name] = {
          count: stats.count,
          size: stats.size,
          storageSize: stats.storageSize,
          avgObjSize: stats.avgObjSize,
          indexes: stats.nindexes,
        };
      } catch (e) {
        collectionStats[coll.name] = { error: e.message };
      }
    }

    // Memory details
    const memUsage = process.memoryUsage();
    const memUsageMB = {
      rss: Math.round(memUsage.rss / 1024 / 1024),
      heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024),
      heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024),
      external: Math.round(memUsage.external / 1024 / 1024),
    };

    // Event loop lag (approximate)
    const eventLoopLag = await new Promise(resolve => {
      const start = process.hrtime.bigint();
      setImmediate(() => {
        const lag = Number(process.hrtime.bigint() - start) / 1_000_000;
        resolve(Math.round(lag * 100) / 100);
      });
    });

    const durationNs = process.hrtime.bigint() - start;
    const durationMs = Number(durationNs) / 1_000_000;

    logBusinessEvent('admin_metrics_accessed', {
      userId: req.user.id,
      durationMs,
    });

    res.json({
      success: true,
      timestamp: new Date().toISOString(),
      requestId: req.requestId,
      responseTimeMs: Math.round(durationMs * 100) / 100,
      database: {
        collections: dbStats.collections,
        objects: dbStats.objects,
        dataSize: dbStats.dataSize,
        storageSize: dbStats.storageSize,
        indexes: dbStats.indexes,
        indexSize: dbStats.indexSize,
        collections: collectionStats,
      },
      memory: memUsageMB,
      eventLoopLagMs: eventLoopLag,
      uptime: Math.floor(process.uptime()),
      pid: process.pid,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch metrics',
      error: error.message,
    });
  }
});

// Readiness check (for Kubernetes)
router.get('/ready', async (req, res) => {
  const isDbConnected = mongoose.connection.readyState === 1;

  if (isDbConnected) {
    res.status(200).json({
      success: true,
      status: 'ready',
      timestamp: new Date().toISOString(),
    });
  } else {
    res.status(503).json({
      success: false,
      status: 'not_ready',
      reason: 'Database not connected',
      timestamp: new Date().toISOString(),
    });
  }
});

// Liveness check (for Kubernetes)
router.get('/live', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: Math.floor(process.uptime()),
  });
});

// Prometheus-compatible metrics endpoint
router.get('/metrics/prometheus', async (req, res) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();
  const loadAvg = os.loadavg();
  const uptime = process.uptime();

  const metrics = [
    `# HELP process_uptime_seconds Process uptime in seconds`,
    `# TYPE process_uptime_seconds gauge`,
    `process_uptime_seconds ${uptime.toFixed(2)}`,
    ``,
    `# HELP process_memory_rss_bytes Resident Set Size in bytes`,
    `# TYPE process_memory_rss_bytes gauge`,
    `process_memory_rss_bytes ${memUsage.rss}`,
    ``,
    `# HELP process_memory_heap_used_bytes Heap used in bytes`,
    `# TYPE process_memory_heap_used_bytes gauge`,
    `process_memory_heap_used_bytes ${memUsage.heapUsed}`,
    ``,
    `# HELP process_memory_heap_total_bytes Heap total in bytes`,
    `# TYPE process_memory_heap_total_bytes gauge`,
    `process_memory_heap_total_bytes ${memUsage.heapTotal}`,
    ``,
    `# HELP process_cpu_user_microseconds Total user CPU time in microseconds`,
    `# TYPE process_cpu_user_microseconds counter`,
    `process_cpu_user_microseconds ${cpuUsage.user}`,
    ``,
    `# HELP process_cpu_system_microseconds Total system CPU time in microseconds`,
    `# TYPE process_cpu_system_microseconds counter`,
    `process_cpu_system_microseconds ${cpuUsage.system}`,
    ``,
    `# HELP system_load_average_1m System load average (1 minute)`,
    `# TYPE system_load_average_1m gauge`,
    `system_load_average_1m ${loadAvg[0]}`,
    ``,
    `# HELP system_load_average_5m System load average (5 minutes)`,
    `# TYPE system_load_average_5m gauge`,
    `system_load_average_5m ${loadAvg[1]}`,
    ``,
    `# HELP system_load_average_15m System load average (15 minutes)`,
    `# TYPE system_load_average_15m gauge`,
    `system_load_average_15m ${loadAvg[2]}`,
    ``,
    `# HELP database_connected Database connection status (1=connected, 0=disconnected)`,
    `# TYPE database_connected gauge`,
    `database_connected ${mongoose.connection.readyState === 1 ? 1 : 0}`,
  ].join('\n');

  res.set('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  res.send(metrics);
});

module.exports = router;