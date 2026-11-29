const Device = require('../models/DeviceStatus'), Alert = require('../models/Alert');
// Demo thresholds only - real values depend on soil type and sensor calibration.
exports.soilCondition = p => (p <= 30 ? 'Dry' : p <= 60 ? 'Moderate' : 'Moist');
exports.createAlert = (type, message, severity = 'warning') => Alert.create({ type, message, severity });
// Marks the ESP32 (and optionally one sensor) as online and stores its last value.
exports.touch = async (sensor, value) => {
  const now = new Date();
  await Device.updateOne({ sensorName: 'esp32' }, { online: true, lastSeen: now }, { upsert: true });
  if (sensor) {
    const set = { online: true, lastSeen: now };
    if (value !== undefined) set.lastValue = String(value);
    await Device.updateOne({ sensorName: sensor }, set, { upsert: true });
  }
};
