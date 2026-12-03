const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from .env file
dotenv.config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
  PORT: process.env.PORT || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  DB_PATH: process.env.DB_PATH || path.resolve(__dirname, '../data/college_budget.db'),
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',
  DEFAULT_COLLEGE_ID: parseInt(process.env.DEFAULT_COLLEGE_ID || '1', 10),
  LOG_LEVEL: process.env.LOG_LEVEL || 'info'
};
