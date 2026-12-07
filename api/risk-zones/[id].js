const db = require('../../lib/db');
const { requireUser, allow } = require('../../lib/auth');

const SEVERITIES = ['low', 'medium', 'high'];
const STATUSES = ['active', 'resolved'];

module.exports = async (req, res) => {
  if (!allow(req, res, ['PUT'])) return;
  try {
    const user = await requireUser(req, res);
    if (!user) return;

    const id = parseInt(req.query.id, 10);
    if (!id) return res.status(400).json({ error: 'Invalid risk zone id.' });

    const { status, severity, description, note } = req.body || {};
    if (status && !STATUSES.includes(status)) return res.status(400).json({ error: 'Invalid status.' });
    if (severity && !SEVERITIES.includes(severity)) return res.status(400).json({ error: 'Invalid severity.' });

    const result = await db.withTx(async (client) => {
      const cur = await client.query('SELECT * FROM risk_zones WHERE id = $1 FOR UPDATE', [id]);
      const zone = cur.rows[0];
      if (!zone) return { code: 404, error: 'Risk zone not found.' };
      if (zone.reporter_id !== user.id && user.role !== 'admin')
        return { code: 403, error: 'Only the reporter or an admin can update this zone.' };

      const newStatus = status || zone.status;
      const newSeverity = severity || zone.severity;
      const newDesc = description !== undefined ? String(description).trim() : zone.description;

      const upd = await client.query(
        `UPDATE risk_zones SET status=$1, severity=$2, description=$3, updated_at=now()
          WHERE id=$4 RETURNING *`,
        [newStatus, newSeverity, newDesc, id]
      );

      let action = 'updated';
      if (newStatus !== zone.status) action = newStatus === 'resolved' ? 'resolved' : 'reopened';

      await client.query(
        `INSERT INTO risk_zone_history
           (risk_zone_id, changed_by, action, old_status, new_status, old_severity, new_severity, note)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
        [id, user.id, action, zone.status, newStatus, zone.severity, newSeverity,
         note ? String(note).trim() : null]
      );
      return { zone: upd.rows[0] };
    });

    if (result.error) return res.status(result.code).json({ error: result.error });
    res.json({ zone: result.zone });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Could not update the risk zone. Try again.' });
  }
};
