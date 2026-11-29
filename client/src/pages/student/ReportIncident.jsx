import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api } from "../../api.js";
import { Field, Load, Msg, Status, Table } from "../../components.jsx";
import { fmt, useLoad } from "../../hooks.js";
import { INCIDENT_TYPES, validateIncident } from "../../validate.js";

// Report Incident (form + my reports)
export default function ReportIncident() {
  const [params] = useSearchParams();
  const q = useLoad(() => Promise.all([api.assignments(), api.incidents()]), []);
  const [f, setF] = useState({ assignment_id: params.get("assignment") || "", incident_type: "Damage", description: "" });
  const [errs, setErrs] = useState({}), [ok, setOk] = useState(""), [top, setTop] = useState(""), [busy, setBusy] = useState(false);
  const set = e => setF({ ...f, [e.target.name]: e.target.value });
  const p = k => ({ id: k, name: k, value: f[k], onChange: set, className: errs[k] ? "bad" : "", "aria-invalid": !!errs[k] });

  async function submit(e) {
    e.preventDefault();
    const v = validateIncident(f);
    setErrs(v); setOk(""); setTop("");
    if (Object.keys(v).length) return;
    setBusy(true);
    try { await api.reportIncident(f); setOk("Incident reported. Staff will follow up."); setF({ ...f, description: "" }); q.reload(); }
    catch (x) { setTop(x.errors ? x.errors.join(" ") : x.error || "Could not send the report."); }
    setBusy(false);
  }
  return (
    <Load q={q}>{([asg, incidents]) => (
      <>
        <div className="panel form"><h3>Report an incident</h3><Msg ok={ok} error={top} />
          {asg.length === 0 ? <p className="empty">You can report an incident once equipment is assigned to you.</p> : (
            <form onSubmit={submit} noValidate>
              <Field name="assignment_id" label="Equipment" required error={errs.assignment_id}>
                <select {...p("assignment_id")}><option value="">Select equipment</option>{asg.map(a => <option key={a.assignment_id} value={a.assignment_id}>{a.asset_tag} (request #{a.request_id})</option>)}</select></Field>
              <Field name="incident_type" label="Type" required error={errs.incident_type}><select {...p("incident_type")}>{INCIDENT_TYPES.map(t => <option key={t}>{t}</option>)}</select></Field>
              <Field name="description" label="What happened?" required error={errs.description}><textarea rows="3" {...p("description")} /></Field>
              <button className="primary" disabled={busy}>{busy ? "Sending…" : "Send report"}</button>
            </form>
          )}
        </div>
        <div className="panel"><h3>My reports</h3>
          <Table heads={["Date", "Unit", "Type", "Description", "Status"]} rows={incidents.map(i => [fmt(i.incident_date), i.asset_tag, i.incident_type, i.description, <Status value={i.incident_status} />])} empty="No incidents reported." /></div>
      </>
    )}</Load>
  );
}
