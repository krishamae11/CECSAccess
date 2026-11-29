import { Router } from "express";
import { pool } from "../db.js";
import { auth, only } from "../auth.js";
import { HttpError, bad, checkId, h, tx } from "../helpers.js";
import { isId, validateCondition, validateIncident, validateMaintenance, validateNotes } from "../validate.js";

const router = Router();
router.use(auth);
const check = errs => { if (Object.keys(errs).length) throw bad(errs); };
const mine = (user, vals, col) => { vals.push(user.id); return `${col} = $${vals.length}`; };
const ownerCol = user => (user.role === "student" ? "r.student_id" : "c.responsible_staff_id");

// ---------- lookups (read only) ----------
router.get("/categories", h(async (req, res) => {
  res.json((await pool.query(
    `SELECT c.category_id, c.category_name, c.requires_training, c.requires_supervision, q.qualification_name,
            st.first_name || ' ' || st.last_name AS managed_by,
            (SELECT COUNT(*) FROM equipment_unit u WHERE u.category_id = c.category_id)::int AS total_units,
            (SELECT COUNT(*) FROM equipment_unit u WHERE u.category_id = c.category_id AND u.equipment_status = 'Available')::int AS available_units,
            (c.requires_supervision OR (c.requires_training AND NOT EXISTS (
               SELECT 1 FROM student_qualification sq WHERE sq.student_id = $1 AND sq.qualification_id = c.required_qualification_id
               AND (sq.expiry_date IS NULL OR sq.expiry_date >= CURRENT_DATE)))) AS needs_supervision
     FROM equipment_category c JOIN staff st ON st.staff_id = c.responsible_staff_id
     LEFT JOIN qualification q ON q.qualification_id = c.required_qualification_id ORDER BY c.category_name`,
    [req.user.role === "student" ? req.user.id : 0])).rows);
}));
router.get("/staff", only("staff"), h(async (_req, res) => {
  res.json((await pool.query("SELECT staff_id, first_name || ' ' || last_name AS full_name FROM staff ORDER BY last_name")).rows);
}));

// ---------- assignments ----------
const ASG = `
  SELECT a.assignment_id, a.request_id, a.assignment_status, a.assigned_at, a.checkout_time, a.return_time,
         u.equipment_id, u.asset_tag, u.equipment_name, u.location,
         sup.first_name || ' ' || sup.last_name AS supervisor_name,
         us.usage_start_time, us.usage_end_time, us.completion_notes,
         r.purpose, c.category_id, c.category_name, s.first_name || ' ' || s.last_name AS student_name,
         (SELECT condition_status FROM condition_record x WHERE x.assignment_id = a.assignment_id AND x.condition_stage = 'Before Use') AS before_condition,
         (SELECT condition_status FROM condition_record x WHERE x.assignment_id = a.assignment_id AND x.condition_stage = 'After Use') AS after_condition
  FROM equipment_assignment a
  JOIN access_request r ON r.request_id = a.request_id JOIN equipment_category c ON c.category_id = r.category_id
  JOIN student s ON s.student_id = r.student_id JOIN equipment_unit u ON u.equipment_id = a.equipment_id
  LEFT JOIN staff sup ON sup.staff_id = a.supervising_staff_id LEFT JOIN usage_record us ON us.assignment_id = a.assignment_id`;

router.get("/assignments", h(async (req, res) => {
  const vals = [];
  res.json((await pool.query(`${ASG} WHERE ${mine(req.user, vals, ownerCol(req.user))} ORDER BY a.assigned_at DESC, a.assignment_id DESC`, vals)).rows);
}));

router.get("/assignments/ready", only("staff"), h(async (req, res) => {
  res.json((await pool.query(
    `SELECT r.request_id, r.category_id, c.category_name, s.first_name || ' ' || s.last_name AS student_name,
            to_char(r.request_date, 'YYYY-MM-DD') AS request_date, to_char(r.requested_start, 'HH24:MI') AS requested_start, to_char(r.requested_end, 'HH24:MI') AS requested_end,
            (c.requires_supervision OR (c.requires_training AND NOT EXISTS (
               SELECT 1 FROM student_qualification sq WHERE sq.student_id = r.student_id AND sq.qualification_id = c.required_qualification_id
               AND (sq.expiry_date IS NULL OR sq.expiry_date >= CURRENT_DATE)))) AS needs_supervision
     FROM access_request r JOIN equipment_category c ON c.category_id = r.category_id JOIN student s ON s.student_id = r.student_id
     WHERE c.responsible_staff_id = $1 AND r.request_status = 'Approved'
       AND NOT EXISTS (SELECT 1 FROM equipment_assignment a WHERE a.request_id = r.request_id)
     ORDER BY r.request_date, r.request_id`, [req.user.id])).rows);
}));

// An assignment is created only for an approved request (Rule 6); restricted equipment needs a supervisor (Rule 12)
router.post("/assignments", only("staff"), h(async (req, res) => {
  const { request_id, equipment_id, supervising_staff_id } = req.body;
  const errs = {};
  if (!isId(request_id)) errs.request_id = "Choose a request.";
  if (!isId(equipment_id)) errs.equipment_id = "Choose a unit.";
  check(errs);
  const created = await tx(async c => {
    const rq = (await c.query(
      `SELECT r.request_status, r.student_id, c.category_id, c.responsible_staff_id, c.requires_supervision, c.requires_training, c.required_qualification_id
       FROM access_request r JOIN equipment_category c ON c.category_id = r.category_id WHERE r.request_id = $1 FOR UPDATE OF r`, [request_id])).rows[0];
    if (!rq || rq.responsible_staff_id !== req.user.id) throw new HttpError(404, "Request not found");
    if (rq.request_status !== "Approved") throw new HttpError(409, "Only approved requests can be assigned");
    if ((await c.query("SELECT 1 FROM equipment_assignment WHERE request_id = $1", [request_id])).rowCount) throw new HttpError(409, "This request already has a unit");
    const unit = await c.query("SELECT 1 FROM equipment_unit WHERE equipment_id = $1 AND category_id = $2 AND equipment_status = 'Available' FOR UPDATE", [equipment_id, rq.category_id]);
    if (!unit.rowCount) throw new HttpError(409, "That unit is not available");
    const qualified = !rq.requires_training || (await c.query(
      "SELECT 1 FROM student_qualification WHERE student_id = $1 AND qualification_id = $2 AND (expiry_date IS NULL OR expiry_date >= CURRENT_DATE)", [rq.student_id, rq.required_qualification_id])).rowCount > 0;
    const needsSup = rq.requires_supervision || !qualified;
    if (needsSup && !isId(supervising_staff_id)) throw bad({ supervising_staff_id: "Restricted equipment needs a supervising staff member." });
    const { rows } = await c.query(
      "INSERT INTO equipment_assignment (request_id, equipment_id, assigned_by, supervising_staff_id, assigned_at, assignment_status) VALUES ($1, $2, $3, $4, NOW(), 'Assigned') RETURNING assignment_id",
      [request_id, equipment_id, req.user.id, needsSup ? supervising_staff_id : null]);
    await c.query("UPDATE equipment_unit SET equipment_status = 'Assigned' WHERE equipment_id = $1", [equipment_id]);
    return rows[0];
  });
  res.status(201).json(created);
}));

// Load one assignment the user is allowed to act on, locked, and check its status
async function loadAssignment(c, user, id, statuses) {
  const vals = [id];
  const a = (await c.query(
    `SELECT a.assignment_id, a.request_id, a.equipment_id, a.assignment_status FROM equipment_assignment a
     JOIN access_request r ON r.request_id = a.request_id JOIN equipment_category c ON c.category_id = r.category_id
     WHERE a.assignment_id = $1 AND ${mine(user, vals, ownerCol(user))} FOR UPDATE OF a`, vals)).rows[0];
  if (!a) throw new HttpError(404, "Assignment not found");
  if (!statuses.includes(a.assignment_status)) throw new HttpError(409, `This step is not available while the status is ${a.assignment_status}`);
  return a;
}

router.post("/assignments/:id/checkout", only("staff"), h(async (req, res) => {
  checkId(req.params.id); check(validateCondition(req.body));
  await tx(async c => {
    await loadAssignment(c, req.user, req.params.id, ["Assigned"]);
    await c.query("INSERT INTO condition_record (assignment_id, condition_stage, recorded_by, condition_status, notes, recorded_at) VALUES ($1, 'Before Use', $2, $3, $4, NOW())",
      [req.params.id, req.user.id, req.body.condition_status, String(req.body.notes ?? "").trim() || null]);
    await c.query("UPDATE equipment_assignment SET assignment_status = 'In use', checkout_time = NOW() WHERE assignment_id = $1", [req.params.id]);
    await c.query("INSERT INTO usage_record (assignment_id, usage_start_time, usage_status) VALUES ($1, NOW(), 'In use')", [req.params.id]);
  });
  res.json({ ok: true });
}));

router.post("/assignments/:id/complete", only("student"), h(async (req, res) => {
  checkId(req.params.id); check(validateNotes(req.body));
  await tx(async c => {
    await loadAssignment(c, req.user, req.params.id, ["In use"]);
    await c.query("UPDATE usage_record SET usage_end_time = NOW(), usage_status = 'Completed', completion_notes = $2 WHERE assignment_id = $1", [req.params.id, String(req.body.notes ?? "").trim() || null]);
    await c.query("UPDATE equipment_assignment SET assignment_status = 'Awaiting return' WHERE assignment_id = $1", [req.params.id]);
  });
  res.json({ ok: true });
}));

router.post("/assignments/:id/return", only("staff"), h(async (req, res) => {
  checkId(req.params.id); check(validateCondition(req.body));
  await tx(async c => {
    const a = await loadAssignment(c, req.user, req.params.id, ["In use", "Awaiting return"]);
    const notes = String(req.body.notes ?? "").trim() || null;
    await c.query("INSERT INTO condition_record (assignment_id, condition_stage, recorded_by, condition_status, notes, recorded_at) VALUES ($1, 'After Use', $2, $3, $4, NOW())", [req.params.id, req.user.id, req.body.condition_status, notes]);
    await c.query("UPDATE usage_record SET usage_end_time = COALESCE(usage_end_time, NOW()), usage_status = 'Completed' WHERE assignment_id = $1", [req.params.id]);
    await c.query("UPDATE equipment_assignment SET assignment_status = 'Returned', return_time = NOW() WHERE assignment_id = $1", [req.params.id]);
    await c.query("UPDATE access_request SET request_status = 'Completed', updated_at = NOW() WHERE request_id = $1", [a.request_id]);
    if (req.body.condition_status === "Damaged") {
      await c.query("UPDATE equipment_unit SET equipment_status = 'Maintenance' WHERE equipment_id = $1", [a.equipment_id]);
      await c.query("INSERT INTO maintenance_record (equipment_id, handled_by, maintenance_date, maintenance_type, maintenance_status, details) VALUES ($1, $2, CURRENT_DATE, 'Repair', 'In progress', $3)", [a.equipment_id, req.user.id, notes || "Damaged on return"]);
    } else await c.query("UPDATE equipment_unit SET equipment_status = 'Available' WHERE equipment_id = $1", [a.equipment_id]);
  });
  res.json({ ok: true });
}));

// ---------- incidents ----------
router.get("/incidents", h(async (req, res) => {
  const vals = [];
  res.json((await pool.query(
    `SELECT i.incident_id, i.assignment_id, i.incident_date, i.incident_type, i.description, i.incident_status, u.asset_tag, c.category_name, r.request_id,
            s.first_name || ' ' || s.last_name AS student_name
     FROM incident_record i JOIN equipment_assignment a ON a.assignment_id = i.assignment_id JOIN access_request r ON r.request_id = a.request_id
     JOIN equipment_category c ON c.category_id = r.category_id JOIN student s ON s.student_id = r.student_id JOIN equipment_unit u ON u.equipment_id = a.equipment_id
     WHERE ${mine(req.user, vals, ownerCol(req.user))} ORDER BY i.incident_date DESC`, vals)).rows);
}));

router.post("/incidents", only("student"), h(async (req, res) => {
  check(validateIncident(req.body));
  const own = await pool.query("SELECT 1 FROM equipment_assignment a JOIN access_request r ON r.request_id = a.request_id WHERE a.assignment_id = $1 AND r.student_id = $2", [req.body.assignment_id, req.user.id]);
  if (!own.rowCount) throw new HttpError(404, "Assignment not found");
  const { rows } = await pool.query(
    "INSERT INTO incident_record (assignment_id, reported_by_student_id, incident_date, incident_type, description, incident_status) VALUES ($1, $2, NOW(), $3, $4, 'Reported') RETURNING incident_id",
    [req.body.assignment_id, req.user.id, req.body.incident_type, String(req.body.description).trim()]);
  res.status(201).json(rows[0]);
}));

router.put("/incidents/:id", only("staff"), h(async (req, res) => {
  checkId(req.params.id);
  if (!["Investigating", "Resolved"].includes(req.body.incident_status)) throw bad({ incident_status: "Choose Investigating or Resolved." });
  const result = await pool.query(
    `UPDATE incident_record i SET incident_status = $1 FROM equipment_assignment a, access_request r, equipment_category c
     WHERE i.incident_id = $2 AND a.assignment_id = i.assignment_id AND r.request_id = a.request_id AND c.category_id = r.category_id AND c.responsible_staff_id = $3
     RETURNING i.incident_id`, [req.body.incident_status, req.params.id, req.user.id]);
  if (!result.rowCount) throw new HttpError(404, "Incident not found");
  res.json({ ok: true });
}));

// ---------- equipment units, maintenance, reports (staff) ----------
router.get("/units", only("staff"), h(async (req, res) => {
  res.json((await pool.query(
    `SELECT u.equipment_id, u.category_id, u.asset_tag, u.equipment_name, u.location, u.equipment_status, c.category_name
     FROM equipment_unit u JOIN equipment_category c ON c.category_id = u.category_id WHERE c.responsible_staff_id = $1 ORDER BY c.category_name, u.asset_tag`, [req.user.id])).rows);
}));

router.get("/maintenance", only("staff"), h(async (req, res) => {
  res.json((await pool.query(
    `SELECT m.maintenance_id, to_char(m.maintenance_date, 'YYYY-MM-DD') AS maintenance_date, m.maintenance_type, m.maintenance_status, m.details, u.asset_tag,
            st.first_name || ' ' || st.last_name AS handled_by_name
     FROM maintenance_record m JOIN equipment_unit u ON u.equipment_id = m.equipment_id JOIN equipment_category c ON c.category_id = u.category_id
     JOIN staff st ON st.staff_id = m.handled_by WHERE c.responsible_staff_id = $1 ORDER BY m.maintenance_date DESC, m.maintenance_id DESC`, [req.user.id])).rows);
}));

async function ownUnit(c, user, id) {
  const u = (await c.query("SELECT u.equipment_status FROM equipment_unit u JOIN equipment_category g ON g.category_id = u.category_id WHERE u.equipment_id = $1 AND g.responsible_staff_id = $2 FOR UPDATE OF u", [id, user.id])).rows[0];
  if (!u) throw new HttpError(404, "Unit not found");
  return u;
}
router.post("/units/:id/maintenance", only("staff"), h(async (req, res) => {
  checkId(req.params.id); check(validateMaintenance(req.body));
  await tx(async c => {
    if ((await ownUnit(c, req.user, req.params.id)).equipment_status !== "Available") throw new HttpError(409, "Only available units can be sent to maintenance");
    await c.query("UPDATE equipment_unit SET equipment_status = 'Maintenance' WHERE equipment_id = $1", [req.params.id]);
    await c.query("INSERT INTO maintenance_record (equipment_id, handled_by, maintenance_date, maintenance_type, maintenance_status, details) VALUES ($1, $2, CURRENT_DATE, $3, 'In progress', $4)",
      [req.params.id, req.user.id, req.body.maintenance_type, String(req.body.details ?? "").trim() || null]);
  });
  res.status(201).json({ ok: true });
}));
router.post("/units/:id/available", only("staff"), h(async (req, res) => {
  checkId(req.params.id);
  await tx(async c => {
    if ((await ownUnit(c, req.user, req.params.id)).equipment_status !== "Maintenance") throw new HttpError(409, "Only units in maintenance can be marked available");
    await c.query("UPDATE equipment_unit SET equipment_status = 'Available' WHERE equipment_id = $1", [req.params.id]);
    await c.query("UPDATE maintenance_record SET maintenance_status = 'Completed' WHERE equipment_id = $1 AND maintenance_status = 'In progress'", [req.params.id]);
  });
  res.json({ ok: true });
}));

router.get("/reports", only("staff"), h(async (req, res) => {
  const cnt = (from, extra = "") => `(SELECT COUNT(*) ${from} ${extra})::int`;
  const viaReq = "FROM %T x JOIN equipment_assignment a ON a.assignment_id = x.assignment_id JOIN access_request r ON r.request_id = a.request_id WHERE r.category_id = c.category_id";
  res.json((await pool.query(
    `SELECT c.category_id, c.category_name,
       ${cnt("FROM access_request r WHERE r.category_id = c.category_id")} AS requests,
       ${cnt("FROM access_request r WHERE r.category_id = c.category_id AND r.request_status IN ('Approved','Completed')")} AS approved,
       ${cnt("FROM access_request r WHERE r.category_id = c.category_id AND r.request_status = 'Rejected'")} AS rejected,
       ${cnt(viaReq.replace("%T", "usage_record"), "AND x.usage_end_time IS NOT NULL")} AS usage_records,
       ${cnt(viaReq.replace("%T", "incident_record"))} AS incidents,
       ${cnt("FROM maintenance_record m JOIN equipment_unit u ON u.equipment_id = m.equipment_id WHERE u.category_id = c.category_id")} AS maintenance
     FROM equipment_category c WHERE c.responsible_staff_id = $1 ORDER BY c.category_name`, [req.user.id])).rows);
}));

export default router;
