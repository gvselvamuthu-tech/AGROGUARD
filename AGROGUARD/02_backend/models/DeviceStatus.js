const m = require('mongoose');
module.exports = m.model('DeviceStatus', new m.Schema({
  sensorName: { type: String, required: true, unique: true },   // esp32, ultrasonic, ir, vibration, rain, soil, relay, buzzer
  online: { type: Boolean, default: true },
  lastSeen: Date,
  lastValue: String
}), 'device_status');
