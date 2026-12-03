/**
 * Express Application Setup
 * Smart College Department Budget Management System
 */

const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const apiRoutes = require('./routes');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// CORS configuration to support frontend workspace headers
app.use(
  cors({
    origin: env.CORS_ORIGIN,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'x-workspace-role',
      'x-department-id',
      'x-college-id',
      'x-user-id'
    ]
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Root route
app.get('/', (req, res) => {
  res.json({
    message: 'Welcome to the Smart College Department Budget Management API',
    version: '1.0.0',
    documentation: '/api/v1/health',
    api_base: '/api/v1'
  });
});

// API Routes
app.use('/api/v1', apiRoutes);

// Catch-all 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Resource not found: [${req.method}] ${req.originalUrl}`
  });
});

// Centralized Error Handler
app.use(errorHandler);

module.exports = app;
