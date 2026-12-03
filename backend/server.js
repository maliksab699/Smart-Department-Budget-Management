/**
 * Server Bootstrap
 * Smart College Department Budget Management System
 */

const app = require('./app');
const env = require('./config/env');
const { initDatabase } = require('./database/initDb');

// Ensure database schema is initialized and demo data is loaded
try {
  initDatabase();
} catch (err) {
  console.error('[FATAL] Failed to initialize database:', err);
  process.exit(1);
}

const server = app.listen(env.PORT, () => {
  console.log(`================================================================`);
  console.log(`🚀 Smart College Budget Management API Server Running`);
  console.log(`📡 URL: http://localhost:${env.PORT}`);
  console.log(`🛠️  Health Check: http://localhost:${env.PORT}/api/v1/health`);
  console.log(`📂 Environment: ${env.NODE_ENV}`);
  console.log(`🔒 Multi-Tenant Department Isolation: Active`);
  console.log(`================================================================`);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\nGracefully shutting down server...');
  server.close(() => {
    console.log('Server stopped.');
    process.exit(0);
  });
});

process.on('SIGTERM', () => {
  server.close(() => {
    process.exit(0);
  });
});
