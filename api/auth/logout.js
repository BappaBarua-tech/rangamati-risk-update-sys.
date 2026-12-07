const { clearSession, allow } = require('../../lib/auth');

module.exports = (req, res) => {
  if (!allow(req, res, ['POST'])) return;
  clearSession(res);
  res.json({ ok: true });
};
