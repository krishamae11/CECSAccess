import { useState } from "react";
import { api } from "../../api.js";
import { FormDialog, Load, Msg, Status, Table, firstError } from "../../components.jsx";
import { useLoad, when } from "../../hooks.js";
import { STATUSES, validateReview } from "../../validate.js";

// Requests (review list): approve, or reject with a reason. Only this staff member's categories are returned.
export default function Requests() {
  const [status, setStatus] = useState("");
  const q = useLoad(() => api.requests(status ? { status } : {}), [status]);
  const [target, setTarget] = useState(null), [ok, setOk] = useState(""), [err, setErr] = useState("");

  async function approve(r) {
    try { await api.review(r.request_id, { decision: "Approved" }); setErr(""); setOk(`Request #${r.request_id} approved.`); q.reload(); }
    catch (e) { setOk(""); setErr(e.error || "Could not approve the request."); }
  }
  async function reject(data) {
    const body = { decision: "Rejected", remarks: data.remarks };
    const errs = validateReview(body);
    if (Object.keys(errs).length) return firstError(errs);
    await api.review(target.request_id, body);
    setOk(`Request #${target.request_id} rejected.`); setTarget(null); q.reload();
  }
  return (
    <>
      <div className="head2"><h2>Access requests</h2></div>
      <Msg ok={ok} error={err} />
      <div className="toolbar"><label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label></div>
      <div className="panel"><Load q={q}>{rows => (
        <Table heads={["ID", "Student", "Category", "Purpose", "Schedule", "Status", "Action"]}
          rows={rows.map(r => [`#${r.request_id}`, r.student_name, r.category_name, r.purpose, when(r), <Status value={r.request_status} />,
            r.request_status === "Pending" ? <><button className="sm" onClick={() => approve(r)}>Approve</button><button className="sm no" onClick={() => setTarget(r)}>Reject</button></> : `Reviewed by ${r.reviewer_name || "—"}`])}
          empty="No requests for your categories." />
      )}</Load></div>
      <FormDialog key={target?.request_id} open={!!target} title={`Reject request #${target?.request_id}`} submitLabel="Reject request" onClose={() => setTarget(null)} onSubmit={reject}>
        <label>Reason *<textarea name="remarks" rows="3" /></label>
      </FormDialog>
    </>
  );
}
