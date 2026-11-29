// Endpoints called by the ESP32. Every request needs the x-api-key header.
const r = require('express').Router(), { body } = require('express-validator');
const apiKey = require('../middleware/apiKey'), validate = require('../middleware/validate'), h = require('../utils/helpers');
const AnimalEntry = require('../models/AnimalEntry'), RainLog = require('../models/RainLog'), SoilData = require('../models/SoilData'), Alert = require('../models/Alert');
r.use(apiKey);

// POST /api/sensors/animal-entry  {sensorSource, distanceCm?}
r.post('/animal-entry', [body('sensorSource').isIn(['ultrasonic', 'ir', 'vibration', 'multiple']), body('distanceCm').optional().isFloat({ min: 0, max: 1000 })], validate, async (req, res, next) => {
  try {
    const { sensorSource, distanceCm } = req.body;
    const e = await AnimalEntry.create({ eventId: 'EVT-' + Date.now().toString(36).toUpperCase(), sensorSource, distanceCm });
    await h.createAlert('intrusion', `Possible intrusion detected by ${sensorSource}` + (distanceCm != null ? ` (${distanceCm} cm)` : ''), 'danger');
    await h.touch(sensorSource === 'multiple' ? null : sensorSource, 'Triggered');
    res.status(201).json(e);
  } catch (x) { next(x); }
});

// POST /api/sensors/rain  {state: "start" | "stop"}  (server records UTC time and calculates duration)
r.post('/rain', [body('state').isIn(['start', 'stop'])], validate, async (req, res, next) => {
  try {
    let rec = await RainLog.findOne({ isActive: true });
    if (req.body.state === 'start') {
      if (!rec) { rec = await RainLog.create({ startedAt: new Date(), isActive: true }); await h.createAlert('rain', 'Rain detected by rain sensor', 'info'); }
    } else if (rec) {
      rec.stoppedAt = new Date(); rec.durationSeconds = Math.round((rec.stoppedAt - rec.startedAt) / 1000); rec.isActive = false;
      await rec.save();
      await h.createAlert('rain', `Rain stopped after ${Math.max(1, Math.round(rec.durationSeconds / 60))} min`, 'info');
    }
    await h.touch('rain', req.body.state === 'start' ? 'Raining' : 'Dry');
    res.json(rec || { ok: true });
  } catch (x) { next(x); }
});

// POST /api/sensors/soil  {rawValue, moisturePercent}
r.post('/soil', [body('rawValue').optional().isInt({ min: 0, max: 4095 }), body('moisturePercent').isFloat({ min: 0, max: 100 })], validate, async (req, res, next) => {
  try {
    const p = Math.round(+req.body.moisturePercent * 10) / 10;
    const d = await SoilData.create({ rawValue: req.body.rawValue, moisturePercent: p, condition: h.soilCondition(p) });
    if (p < (+process.env.LOW_SOIL_PERCENT || 30)) {
      const recent = await Alert.findOne({ type: 'soil', createdAt: { $gte: new Date(Date.now() - 6 * 3600e3) } });
      if (!recent) await h.createAlert('soil', `Low soil moisture: ${p}%`, 'warning');
    }
    await h.touch('soil', p + '%');
    res.status(201).json(d);
  } catch (x) { next(x); }
});

// POST /api/sensors/heartbeat  - live values every few seconds (keeps device "online")
r.post('/heartbeat', [body('ultrasonicCm').optional().isFloat(), ...['ir', 'vibration', 'raining', 'relay', 'buzzer'].map(k => body(k).optional().isBoolean()), body('soilPercent').optional().isFloat()], validate, async (req, res, next) => {
  try {
    const b = req.body, yn = (v, a, c) => (v == null ? null : v ? a : c);
    await h.touch(null);
    const vals = { ultrasonic: b.ultrasonicCm != null ? b.ultrasonicCm + ' cm' : null, ir: yn(b.ir, 'Triggered', 'Clear'), vibration: yn(b.vibration, 'Triggered', 'Clear'), rain: yn(b.raining, 'Raining', 'Dry'), soil: b.soilPercent != null ? b.soilPercent + '%' : null, relay: yn(b.relay, 'ON', 'OFF'), buzzer: yn(b.buzzer, 'ON', 'OFF') };
    for (const [k, v] of Object.entries(vals)) if (v !== null) await h.touch(k, v);
    res.json({ ok: true });
  } catch (x) { next(x); }
});
module.exports = r;
