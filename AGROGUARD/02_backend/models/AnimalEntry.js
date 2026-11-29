const m = require('mongoose');
module.exports = m.model('AnimalEntry', new m.Schema({
  eventId: { type: String, required: true, unique: true },
  sensorSource: { type: String, enum: ['ultrasonic', 'ir', 'vibration', 'multiple'], required: true },
  distanceCm: Number,
  status: { type: String, enum: ['Open', 'Acknowledged', 'Ignored', 'Closed'], default: 'Open' },
  detectedAt: { type: Date, default: Date.now, index: true }   // stored in UTC
}), 'animal_entries');
