const db = require('../lib/db');
const { requireUser, allow } = require('../lib/auth');

module.exports = async (req, res) => {
  if (!allow(req, res, ['GET'])) return;
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const zoneId = parseInt(req.query.zoneId, 10) || null;
    const { rows } = await db.query(
      `SELECT h.id, h.risk_zone_id, h.action, h.old_status, h.new_status,
              h.old_severity, h.new_severity, h.note, h.changed_at,
              z.type, z.area, u.name AS changed_by_name
         FROM risk_zone_history h
         JOIN risk_zones z ON z.id = h.risk_zone_id
         JOIN users u ON u.id = h.changed_by
        WHERE ($1::int IS NULL OR h.risk_zone_id = $1)
        ORDER BY h.changed_at DESC
        LIMIT 100`,
      [zoneId]
    );
    res.json({ history: rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not load history.' });
  }
};
