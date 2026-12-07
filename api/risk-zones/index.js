const db = require('../../lib/db');
const { requireUser, allow } = require('../../lib/auth');

const TYPES = ['landslide', 'flood', 'road_collapse', 'storm', 'fire', 'other'];
const SEVERITIES = ['low', 'medium', 'high'];

module.exports = async (req, res) => {
  if (!allow(req, res, ['GET', 'POST'])) return;
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    // ---- List zones -------------------------------------------------
    if (req.method === 'GET') {
      const status = req.query.status === 'resolved' ? 'resolved' : 'active';
      const { rows } = await db.query(
        `SELECT z.*, u.name AS reporter_name
           FROM risk_zones z
           JOIN users u ON u.id = z.reporter_id
          WHERE z.status = $1
          ORDER BY z.created_at DESC
          LIMIT 100`,
        [status]
      );
      return res.json({ zones: rows });
    }

    // ---- Create zone ------------------------------------------------
    const { type, severity, area, description, lat, lng, radius_m } = req.body || {};

    if (!TYPES.includes(type)) return res.status(400).json({ error: 'Choose a risk type.' });
    if (!SEVERITIES.includes(severity)) return res.status(400).json({ error: 'Choose a severity level.' });
    if (!area || String(area).trim().length < 2) return res.status(400).json({ error: 'Enter the area name.' });

    const latN = lat === '' || lat == null ? null : Number(lat);
    const lngN = lng === '' || lng == null ? null : Number(lng);
    if ((latN !== null && (isNaN(latN) || latN < -90 || latN > 90)) ||
        (lngN !== null && (isNaN(lngN) || lngN < -180 || lngN > 180)))
      return res.status(400).json({ error: 'Latitude or longitude is not valid.' });

    const radius = Math.min(Math.max(parseInt(radius_m, 10) || 500, 50), 20000);

    const zone = await db.withTx(async (client) => {
      const ins = await client.query(
        `INSERT INTO risk_zones (reporter_id, type, severity, description, area, lat, lng, radius_m)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [user.id, type, severity, description ? String(description).trim() : null,
         String(area).trim(), latN, lngN, radius]
      );
      await client.query(
        `INSERT INTO risk_zone_history (risk_zone_id, changed_by, action, new_status, new_severity)
         VALUES ($1,$2,'created','active',$3)`,
        [ins.rows[0].id, user.id, severity]
      );
      return ins.rows[0];
    });

    // NEXT STEP: find subscribers inside this area and send SMS here.
    res.status(201).json({ zone });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not save the risk zone. Try again.' });
  }
};
