import { Router } from "express";
import { pool } from "../db.js";
import { auth, only } from "../auth.js";
import { HttpError, bad, checkId, h } from "../helpers.js";
import { validateRequest, validateReview } from "../validate.js";

const router = Router();
router.use(auth);

// Major table: access_request (full CRUD). Students see their own rows; staff see only their categories (Rule 15).
const SELECT = `
  SELECT r.request_id, r.student_id, r.category_id, r.purpose,
         to_char(r.request_date, 'YYYY-MM-DD') AS request_date,
         to_char(r.requested_start, 'HH24:MI') AS requested_start,
         to_char(r.requested_end, 'HH24:MI') AS requested_end,
         r.request_status, r.reviewed_by, r.reviewed_at, r.remarks, r.created_at, r.updated_at,
         s.first_name || ' ' || s.last_name AS student_name,
         c.category_name, c.requires_training, c.requires_supervision,
         st.first_name || ' ' || st.last_name AS reviewer_name,
         EXISTS (SELECT 1 FROM equipment_assignment a WHERE a.request_id = r.request_id) AS has_assignment
  FROM access_request r
  JOIN student s ON s.student_id = r.student_id
  JOIN equipment_category c ON c.category_id = r.category_id
  LEFT JOIN staff st ON st.staff_id = r.reviewed_by`;

const scope = (user, vals) => { vals.push(user.id); return user.role === "student" ? `r.student_id = $${vals.length}` : `c.responsible_staff_id = $${vals.length}`; };
const getOne = async (user, id) => {
  const vals = [id];
  return (await pool.query(`${SELECT} WHERE r.request_id = $1 AND ${scope(user, vals)}`, vals)).rows[0];
};
const fkError = err => { if (err.code === "23503") throw bad({ category_id: "That category does not exist." }); throw err; };

router.get("/", h(async (req, res) => {
  const { q, status, category_id } = req.query, vals = [], where = [];
  where.push(scope(req.user, vals));
  if (q) { vals.push(`%${String(q).trim()}%`); where.push(`(r.purpose ILIKE $${vals.length} OR c.category_name ILIKE $${vals.length} OR (s.first_name || ' ' || s.last_name) ILIKE $${vals.length})`); }
  if (status) { vals.push(status); where.push(`r.request_status = $${vals.length}`); }
  if (category_id && /^[1-9]\d*$/.test(category_id)) { vals.push(category_id); where.push(`r.category_id = $${vals.length}`); }
  res.json((await pool.query(`${SELECT} WHERE ${where.join(" AND ")} ORDER BY r.created_at DESC, r.request_id DESC`, vals)).rows);
}));

router.get("/:id", h(async (req, res) => {
  checkId(req.params.id);
  const row = await getOne(req.user, req.params.id);
  if (!row) throw new HttpError(404, "Request not found");
  const a = (await pool.query(
    `SELECT a.assignment_id, a.assignment_status, a.assigned_at, a.checkout_time, a.return_time, u.asset_tag, u.equipment_name, u.location,
            sup.first_name || ' ' || sup.last_name AS supervisor_name, us.usage_start_time, us.usage_end_time, us.completion_notes
     FROM equipment_assignment a JOIN equipment_unit u ON u.equipment_id = a.equipment_id
     LEFT JOIN staff sup ON sup.staff_id = a.supervising_staff_id LEFT JOIN usage_record us ON us.assignment_id = a.assignment_id
     WHERE a.request_id = $1`, [row.request_id])).rows[0] || null;
  const conditions = a ? (await pool.query(
    `SELECT cr.condition_stage, cr.condition_status, cr.notes, cr.recorded_at, st.first_name || ' ' || st.last_name AS recorded_by_name
     FROM condition_record cr JOIN staff st ON st.staff_id = cr.recorded_by WHERE cr.assignment_id = $1 ORDER BY cr.recorded_at`, [a.assignment_id])).rows : [];
  const incidents = a ? (await pool.query(
    "SELECT incident_id, incident_date, incident_type, description, incident_status FROM incident_record WHERE assignment_id = $1 ORDER BY incident_date DESC", [a.assignment_id])).rows : [];
  res.json({ ...row, assignment: a, conditions, incidents });
}));

router.post("/", only("student"), h(async (req, res) => {
  const errs = validateRequest(req.body);
  if (Object.keys(errs).length) throw bad(errs);
  const b = req.body;
  try {
    const { rows } = await pool.query(
      `INSERT INTO access_request (student_id, category_id, purpose, request_date, requested_start, requested_end, request_status)
       VALUES ($1, $2, $3, $4, $5, $6, 'Pending') RETURNING request_id`,
      [req.user.id, b.category_id, String(b.purpose).trim(), b.request_date, b.requested_start, b.requested_end]);
    res.status(201).json(await getOne(req.user, rows[0].request_id));
  } catch (err) { fkError(err); }
}));

router.put("/:id", only("student"), h(async (req, res) => {
  checkId(req.params.id);
  const errs = validateRequest(req.body);
  if (Object.keys(errs).length) throw bad(errs);
  const b = req.body;
  try {
    const result = await pool.query(
      `UPDATE access_request SET category_id = $1, purpose = $2, request_date = $3, requested_start = $4, requested_end = $5, updated_at = NOW()
       WHERE request_id = $6 AND student_id = $7 AND request_status = 'Pending' RETURNING request_id`,
      [b.category_id, String(b.purpose).trim(), b.request_date, b.requested_start, b.requested_end, req.params.id, req.user.id]);
    if (result.rowCount === 0) {
      if (await getOne(req.user, req.params.id)) throw new HttpError(409, "Only Pending requests can be edited");
      throw new HttpError(404, "Request not found");
    }
    res.json(await getOne(req.user, req.params.id));
  } catch (err) { fkError(err); }
}));

router.delete("/:id", only("student"), h(async (req, res) => {
  checkId(req.params.id);
  const result = await pool.query("DELETE FROM access_request WHERE request_id = $1 AND student_id = $2 AND request_status = 'Pending'", [req.params.id, req.user.id]);
  if (result.rowCount === 0) {
    if (await getOne(req.user, req.params.id)) throw new HttpError(409, "Only Pending requests can be deleted");
    throw new HttpError(404, "Request not found");
  }
  res.status(204).end();
}));

// Staff review: approve or reject a Pending request in one of their categories
router.post("/:id/review", only("staff"), h(async (req, res) => {
  checkId(req.params.id);
  const errs = validateReview(req.body);
  if (Object.keys(errs).length) throw bad(errs);
  const row = await getOne(req.user, req.params.id);
  if (!row) throw new HttpError(404, "Request not found");
  if (row.request_status !== "Pending") throw new HttpError(409, "Only Pending requests can be reviewed");
  await pool.query(
    "UPDATE access_request SET request_status = $1, remarks = $2, reviewed_by = $3, reviewed_at = NOW(), updated_at = NOW() WHERE request_id = $4",
    [req.body.decision, String(req.body.remarks ?? "").trim() || null, req.user.id, req.params.id]);
  res.json(await getOne(req.user, req.params.id));
}));

export default router;
