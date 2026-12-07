const { getUser, allow } = require('../../lib/auth');

module.exports = async (req, res) => {
  if (!allow(req, res, ['GET'])) return;
  try {
    const user = await getUser(req);
    res.json({ user }); // user is null when logged out
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error.' });
  }
};
