const jwt = require('jsonwebtoken');
const db = require('./db');

const COOKIE = 'rz_token';
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function secret() {
  if (!process.env.JWT_SECRET) throw new Error('JWT_SECRET is not set');
  return process.env.JWT_SECRET;
}

function parseCookies(header = '') {
  const out = {};
  header.split(';').forEach((part) => {
    const i = part.indexOf('=');
    if (i > -1) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function setSession(res, user) {
  const token = jwt.sign({ id: user.id }, secret(), { expiresIn: MAX_AGE });
  const secure = process.env.VERCEL ? '; Secure' : '';
  res.setHeader(
    'Set-Cookie',
    `${COOKIE}=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${MAX_AGE}${secure}`
  );
}

function clearSession(res) {
  res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`);
}

// Returns the logged-in user (from the database) or null
async function getUser(req) {
  const token = parseCookies(req.headers.cookie)[COOKIE];
  if (!token) return null;
  try {
    const { id } = jwt.verify(token, secret());
    const { rows } = await db.query(
      'SELECT id, name, phone, role, area FROM users WHERE id = $1',
      [id]
    );
    return rows[0] || null;
  } catch {
    return null;
  }
}

// Sends 401 and returns null if not logged in
async function requireUser(req, res) {
  const user = await getUser(req);
  if (!user) {
    res.status(401).json({ error: 'Please log in to continue.' });
    return null;
  }
  return user;
}

// Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX -> returns 01XXXXXXXXX or null
function normalizePhone(input) {
  const digits = String(input || '').replace(/[\s-]/g, '').replace(/^\+?88/, '');
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

function allow(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.setHeader('Allow', methods.join(', '));
    res.status(405).json({ error: 'Method not allowed' });
    return false;
  }
  return true;
}

module.exports = { setSession, clearSession, getUser, requireUser, normalizePhone, allow };
