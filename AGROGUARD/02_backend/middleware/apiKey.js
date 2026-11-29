const crypto = require('crypto');
module.exports = (req, res, next) => {
  const a = Buffer.from(String(req.headers['x-api-key'] || '')), b = Buffer.from(process.env.DEVICE_API_KEY || '');
  if (!b.length || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(401).json({ error: 'Invalid API key' });
  next();
};
