// Shared rules: the same file is used in the browser (client/src/validate.js) and on the server (SR3).
export const STATUSES = ["Pending", "Approved", "Rejected", "Completed"];
export const CONDITIONS = ["Good", "Fair", "Damaged"];
export const INCIDENT_TYPES = ["Damage", "Malfunction", "Missing part", "Other"];
export const MAINT_TYPES = ["Inspection", "Repair", "Cleaning"];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const s = v => String(v ?? "").trim();
const isDate = v => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + "T00:00:00Z").toISOString().slice(0, 10) === v;
export const isId = v => /^[1-9]\d*$/.test(s(v));
const longer = (v, n) => s(v).length > n;

export function validateRequest(b = {}) {
  const e = {};
  if (!isId(b.category_id)) e.category_id = "Choose an equipment category.";
  if (!s(b.purpose)) e.purpose = "Enter the purpose of your request.";
  else if (longer(b.purpose, 255)) e.purpose = "Purpose must be 255 characters or fewer.";
  if (!isDate(s(b.request_date))) e.request_date = "Enter a valid date.";
  if (!TIME.test(s(b.requested_start))) e.requested_start = "Enter a start time.";
  if (!TIME.test(s(b.requested_end))) e.requested_end = "Enter an end time.";
  else if (!e.requested_start && s(b.requested_end) <= s(b.requested_start)) e.requested_end = "End time must be after start time.";
  return e;
}
export function validateReview(b = {}) {
  const e = {};
  if (!["Approved", "Rejected"].includes(b.decision)) e.decision = "Choose Approved or Rejected.";
  if (longer(b.remarks, 500)) e.remarks = "Remarks must be 500 characters or fewer.";
  else if (b.decision === "Rejected" && !s(b.remarks)) e.remarks = "Give a reason so the student knows what to change.";
  return e;
}
export function validateCondition(b = {}) {
  const e = {};
  if (!CONDITIONS.includes(b.condition_status)) e.condition_status = "Choose the equipment condition.";
  if (longer(b.notes, 500)) e.notes = "Notes must be 500 characters or fewer.";
  return e;
}
export function validateNotes(b = {}) { return longer(b.notes, 500) ? { notes: "Notes must be 500 characters or fewer." } : {}; }
export function validateIncident(b = {}) {
  const e = {};
  if (!isId(b.assignment_id)) e.assignment_id = "Choose the equipment.";
  if (!INCIDENT_TYPES.includes(b.incident_type)) e.incident_type = "Choose an incident type.";
  if (!s(b.description)) e.description = "Describe what happened.";
  else if (longer(b.description, 1000)) e.description = "Description must be 1000 characters or fewer.";
  return e;
}
export function validateMaintenance(b = {}) {
  const e = {};
  if (!MAINT_TYPES.includes(b.maintenance_type)) e.maintenance_type = "Choose a maintenance type.";
  if (longer(b.details, 500)) e.details = "Details must be 500 characters or fewer.";
  return e;
}
