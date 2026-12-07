const bcrypt = require('bcryptjs');
const db = require('../../lib/db');
const { setSession, normalizePhone, allow } = require('../../lib/auth');

module.exports = async (req, res) => {
  if (!allow(req, res, ['POST'])) return;
  try {
    const { name, phone, password, area } = req.body || {};
    const cleanPhone = normalizePhone(phone);

    if (!name || String(name).trim().length < 2)
      return res.status(400).json({ error: 'Enter your full name.' });
    if (!cleanPhone)
      return res.status(400).json({ error: 'Enter a valid Bangladeshi mobile number, e.g. 01712345678.' });
    if (!password || String(password).length < 6)
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });

    const hash = await bcrypt.hash(String(password), 10);
    const { rows } = await db.query(
      `INSERT INTO users (name, phone, password_hash, area)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, phone, role, area`,
      [String(name).trim(), cleanPhone, hash, area ? String(area).trim() : null]
    );

    setSession(res, rows[0]);
    res.status(201).json({ user: rows[0] });
  } catch (err) {
    if (err.code === '23505')
      return res.status(409).json({ error: 'This phone number is already registered. Log in instead.' });
    console.error(err);
    res.status(500).json({ error: 'Could not create the account. Try again.' });
  }
};
