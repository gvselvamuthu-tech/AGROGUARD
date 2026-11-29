const m = require('mongoose');
module.exports = m.model('Alert', new m.Schema({
  type: { type: String, enum: ['intrusion', 'rain', 'soil', 'offline'], required: true },
  severity: { type: String, enum: ['info', 'warning', 'danger'], default: 'warning' },
  message: { type: String, required: true },
  isRead: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now, index: true }
}), 'alerts');
