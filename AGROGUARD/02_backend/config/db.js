const mongoose = require('mongoose');
let connecting = null;
// Cached connection: works both for the long-running local server and for
// Vercel serverless functions (containers are reused between requests).
module.exports = async () => {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    connecting = mongoose.connect(process.env.MONGODB_URI)
      .then(() => console.log('MongoDB Atlas connected'))
      .catch(e => { connecting = null; throw e; });
  }
  await connecting;
};
