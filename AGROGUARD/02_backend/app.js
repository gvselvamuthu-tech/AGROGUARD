const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express'), cors = require('cors'), helmet = require('helmet'), rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');

const app = express();
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdnjs.cloudflare.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"]
    }
  }
}));
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 300 }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));

// Make sure MongoDB is connected before API calls (Vercel serverless entry point).
app.use('/api', async (req, res, next) => {
  try { await connectDB(); next(); }
  catch (e) { console.error('MongoDB connection failed:', e.message); res.status(500).json({ error: 'Database connection failed' }); }
});
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/sensors', require('./routes/sensor.routes'));   // used by ESP32 (API key)
app.use('/api', require('./routes/data.routes'));              // used by website (login token)

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err.message);
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid value' });
  res.status(500).json({ error: 'Server error' });
});

module.exports = app;
