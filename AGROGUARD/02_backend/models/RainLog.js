const m = require('mongoose');
module.exports = m.model('RainLog', new m.Schema({
  startedAt: { type: Date, required: true, index: true },
  stoppedAt: Date,
  durationSeconds: Number,
  isActive: { type: Boolean, default: true }
}), 'rain_logs');
