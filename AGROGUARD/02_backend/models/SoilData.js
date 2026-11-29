const m = require('mongoose');
module.exports = m.model('SoilData', new m.Schema({
  rawValue: Number,
  moisturePercent: { type: Number, min: 0, max: 100, required: true },
  condition: { type: String, enum: ['Dry', 'Moderate', 'Moist'] },
  recordedAt: { type: Date, default: Date.now, index: true }
}), 'soil_data');
