// Endpoints used by the website. Every request needs a login token.
const r = require('express').Router(), { body, param } = require('express-validator');
const auth = require('../middleware/auth'), validate = require('../middleware/validate');
const AnimalEntry = require('../models/AnimalEntry'), RainLog = require('../models/RainLog'), SoilData = require('../models/SoilData'), WeatherData = require('../models/WeatherData'), Alert = require('../models/Alert'), Device = require('../models/DeviceStatus');
r.use(auth);
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

// GET /api/animal-entries?q=&sensor=&status=&from=YYYY-MM-DD&to=YYYY-MM-DD&page=1&limit=10
r.get('/animal-entries', wrap(async (req, res) => {
  const { q, sensor, status, from, to } = req.query, page = Math.max(1, +req.query.page || 1), limit = Math.min(100, +req.query.limit || 10), f = {};
  if (sensor) f.sensorSource = String(sensor);
  if (status) f.status = String(status);
  if (q) f.eventId = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  if (from || to) { f.detectedAt = {}; if (from) f.detectedAt.$gte = new Date(from); if (to) f.detectedAt.$lte = new Date(new Date(to).getTime() + 864e5 - 1); }
  const [items, total] = await Promise.all([AnimalEntry.find(f).sort({ detectedAt: -1 }).skip((page - 1) * limit).limit(limit), AnimalEntry.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
}));

// PATCH /api/animal-entries/:id/status  {status}
r.patch('/animal-entries/:id/status', [param('id').isMongoId(), body('status').isIn(['Open', 'Acknowledged', 'Ignored', 'Closed'])], validate, wrap(async (req, res) => {
  const e = await AnimalEntry.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
  e ? res.json(e) : res.status(404).json({ error: 'Event not found' });
}));

r.get('/rain-records', wrap(async (req, res) => res.json(await RainLog.find().sort({ startedAt: -1 }).limit(50))));
r.get('/soil-data', wrap(async (req, res) => res.json(await SoilData.find().sort({ recordedAt: -1 }).limit(100))));
r.get('/alerts', wrap(async (req, res) => res.json(await Alert.find().sort({ createdAt: -1 }).limit(100))));
r.patch('/alerts/:id/read', [param('id').isMongoId()], validate, wrap(async (req, res) => res.json(await Alert.findByIdAndUpdate(req.params.id, { isRead: true }, { new: true }))));
r.get('/devices', wrap(async (req, res) => res.json(await Device.find().sort({ sensorName: 1 }))));

// GET /api/weather  (Open-Meteo forecast, cached 10 min). This is FORECAST data, not the rain sensor.
const codes = { 0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast', 45: 'Fog', 48: 'Fog', 51: 'Light drizzle', 53: 'Drizzle', 55: 'Heavy drizzle', 61: 'Light rain', 63: 'Rain', 65: 'Heavy rain', 80: 'Rain showers', 81: 'Rain showers', 82: 'Violent showers', 95: 'Thunderstorm', 96: 'Thunderstorm', 99: 'Thunderstorm' };
let cache = null;
r.get('/weather', wrap(async (req, res) => {
  if (cache && Date.now() - cache.at < 600000) return res.json(cache.data);
  const { FARM_LAT: lat, FARM_LON: lon } = process.env;
  if (!lat || !lon) return res.status(400).json({ error: 'Set FARM_LAT and FARM_LON in .env' });
  const resp = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}&longitude=${encodeURIComponent(lon)}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&hourly=precipitation_probability&forecast_hours=6&timezone=UTC`);
  if (!resp.ok) throw new Error('Weather API failed');
  const j = await resp.json();
  const data = { temperature: j.current.temperature_2m, humidity: j.current.relative_humidity_2m, windSpeed: j.current.wind_speed_10m, condition: codes[j.current.weather_code] || 'Unknown', rainProbability: j.hourly.time.map((t, i) => ({ time: t + 'Z', percent: j.hourly.precipitation_probability[i] })), updatedAt: new Date() };
  await WeatherData.create(data);
  cache = { at: Date.now(), data };
  res.json(data);
}));

// GET /api/dashboard  - everything the home page needs in one call
r.get('/dashboard', wrap(async (req, res) => {
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const since = new Date(Date.now() - 864e5);
  const [intrusionsToday, lastEvent, rain, soil, esp, soilTrend, last24, recent] = await Promise.all([
    AnimalEntry.countDocuments({ detectedAt: { $gte: start } }), AnimalEntry.findOne().sort({ detectedAt: -1 }),
    RainLog.findOne().sort({ startedAt: -1 }), SoilData.findOne().sort({ recordedAt: -1 }), Device.findOne({ sensorName: 'esp32' }),
    SoilData.find({ recordedAt: { $gte: since } }).sort({ recordedAt: 1 }).limit(48), AnimalEntry.find({ detectedAt: { $gte: since } }), Alert.find().sort({ createdAt: -1 }).limit(6)]);
  const intrusionTrend = Array(24).fill(0);
  last24.forEach(e => { const hr = Math.floor((Date.now() - e.detectedAt) / 36e5); if (hr >= 0 && hr < 24) intrusionTrend[23 - hr]++; });
  res.json({ intrusionsToday, lastEvent, rain, soil, deviceOnline: !!(esp && esp.online), lastSeen: esp && esp.lastSeen, soilTrend: soilTrend.map(s => s.moisturePercent), intrusionTrend, recent });
}));
module.exports = r;
