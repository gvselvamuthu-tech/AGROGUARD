const Device = require('../models/DeviceStatus'), { createAlert } = require('./helpers');
// Every 30 s: if the ESP32 sent nothing for OFFLINE_MINUTES, mark offline and raise one alert.
exports.startOfflineWatcher = () => setInterval(async () => {
  try {
    const limit = new Date(Date.now() - (+process.env.OFFLINE_MINUTES || 2) * 60000);
    const d = await Device.findOneAndUpdate({ sensorName: 'esp32', online: true, lastSeen: { $lt: limit } }, { online: false });
    if (d) {
      await Device.updateMany({ sensorName: { $ne: 'esp32' } }, { online: false });
      await createAlert('offline', 'ESP32 controller is offline (no data received)', 'danger');
    }
  } catch (e) { console.error('offline check:', e.message); }
}, 30000);
