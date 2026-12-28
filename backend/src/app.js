const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const apiRoutes = require('./routes');
const openapiSpec = require('./docs/openapi');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const config = require('./config/env');

const app = express();

// Security HTTP headers (relax CSP only for Swagger UI assets on /api-docs)
const defaultHelmet = helmet();
const swaggerHelmet = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:']
    }
  }
});
app.use((req, res, next) => {
  if (req.path.startsWith('/api-docs')) {
    return swaggerHelmet(req, res, next);
  }
  return defaultHelmet(req, res, next);
});

// CORS Configuration
const allowedOrigins = [
  config.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:3000',
  'http://127.0.0.1:5173'
];

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps, curl, or supertest)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(null, true); // Dev-friendly permissive CORS
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
  })
);

// Body Parsers
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Mount Interactive API Docs (Swagger UI)
app.get('/api-docs.json', (req, res) => res.json(openapiSpec));
app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'Smart ATS API Docs',
    swaggerOptions: { persistAuthorization: true }
  })
);

// Mount API Version 1
app.use('/api/v1', apiRoutes);

// Catch-all 404
app.use(notFoundHandler);

// Centralized Error Handling
app.use(errorHandler);

module.exports = app;

