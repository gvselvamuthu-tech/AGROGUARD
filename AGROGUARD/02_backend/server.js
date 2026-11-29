require('dotenv').config();
const express = require('express'), cors = require('cors'), helmet = require('helmet'), rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const { startOfflineWatcher } = require('./utils/offlineWatcher');

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : true }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, max: 300 }));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/sensors', require('./routes/sensor.routes'));   // used by ESP32 (API key)
app.use('/api', require('./routes/data.routes'));              // used by website (login token)

app.use((req, res) => res.status(404).json({ error: 'Not found' }));
app.use((err, req, res, next) => {
  console.error(err.message);
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid value' });
  res.status(500).json({ error: 'Server error' });
});

connectDB().then(() => {
  app.listen(process.env.PORT || 5000, () => console.log('AGROGUARD API running on port ' + (process.env.PORT || 5000)));
  startOfflineWatcher();
});
