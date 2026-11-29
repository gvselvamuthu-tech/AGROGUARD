const r = require('express').Router(), jwt = require('jsonwebtoken'), crypto = require('crypto');
const { body } = require('express-validator'), validate = require('../middleware/validate');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

// POST /api/auth/login  -> returns a token for the website
r.post('/login', [body('email').isEmail(), body('password').isString().isLength({ min: 1, max: 100 })], validate, (req, res) => {
  const { email, password } = req.body;
  if (!same(email, process.env.ADMIN_EMAIL) || !same(password, process.env.ADMIN_PASSWORD)) return res.status(401).json({ error: 'Wrong email or password' });
  res.json({ token: jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { expiresIn: '12h' }) });
});
module.exports = r;
