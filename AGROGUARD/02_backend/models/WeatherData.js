const m = require('mongoose');
module.exports = m.model('WeatherData', new m.Schema({
  temperature: Number, humidity: Number, windSpeed: Number, condition: String,
  rainProbability: [{ time: Date, percent: Number }],
  updatedAt: { type: Date, default: Date.now }
}), 'weather_data');
