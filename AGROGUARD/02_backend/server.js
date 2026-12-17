// Local development entry point: `npm start` (runs on PORT, default 5000).
// On Vercel this file is NOT used — see ../api/index.js which exports app.js.
const app = require('./app');
const connectDB = require('./config/db');
const { startOfflineWatcher } = require('./utils/offlineWatcher');

connectDB()
  .then(() => {
    app.listen(process.env.PORT || 5000, () => console.log('AGROGUARD API running on port ' + (process.env.PORT || 5000)));
    startOfflineWatcher();
  })
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });
