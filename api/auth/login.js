const bcrypt = require('bcryptjs');
const db = require('../../lib/db');
const { setSession, normalizePhone, allow } = require('../../lib/auth');

module.exports = async (req, res) => {
  if (!allow(req, res, ['POST'])) return;
  try {
    const { phone, password } = req.body || {};
    const cleanPhone = normalizePhone(phone);
    if (!cleanPhone || !password)
      return res.status(400).json({ error: 'Enter your phone number and password.' });

    const { rows } = await db.query('SELECT * FROM users WHERE phone = $1', [cleanPhone]);
    const row = rows[0];
    const ok = row && (await bcrypt.compare(String(password), row.password_hash));
    if (!ok) return res.status(401).json({ error: 'Phone number or password is incorrect.' });

    const user = { id: row.id, name: row.name, phone: row.phone, role: row.role, area: row.area };
    setSession(res, user);
    res.json({ user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not log in. Try again.' });
  }
};
