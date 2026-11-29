import { Fragment, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api.js";
import { ConfirmDialog, Load, Msg, Status, Table } from "../../components.jsx";
import { fmt, useLoad } from "../../hooks.js";

const Info = ({ title, rows, children }) => (
  <div className="panel"><div className="head2"><h3>{title}</h3>{children}</div>
    <dl className="kv">{rows.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v ?? "—"}</dd></Fragment>)}</dl></div>
);

// Request view (detail): the request with its assignment, usage, condition records and incidents
export default function RequestDetail() {
  const { id } = useParams(), nav = useNavigate();
  const q = useLoad(() => api.request(id), [id]);
  const [ask, setAsk] = useState(false), [err, setErr] = useState("");

  async function remove() {
    setAsk(false);
    try { await api.deleteRequest(id); nav("/requests", { state: { msg: `Request #${id} deleted.` } }); }
    catch (e) { setErr(e.error || "Could not delete the request."); }
  }
  if (q.error && q.data === null && q.loading === false) {
    return <div className="emptybox"><h3>{q.error === "Request not found" ? "Request not found." : q.error}</h3><Link className="ghost btnlink" to="/requests">← Back to list</Link></div>;
  }
  return (
    <Load q={q}>{r => {
      const a = r.assignment, pending = r.request_status === "Pending";
      return (
        <>
          <div className="head2"><h2>Request #{r.request_id}</h2><Status value={r.request_status} /></div>
          <Msg error={err} />
          <div className="grid2">
            <Info title="Request" rows={[["Purpose", r.purpose], ["Date needed", r.request_date], ["Time", `${r.requested_start} – ${r.requested_end}`], ["Status", <Status value={r.request_status} />], ["Reviewed by", r.reviewer_name], ["Reviewed at", r.reviewed_at && fmt(r.reviewed_at)], ["Remarks", r.remarks]]} />
            <Info title="Equipment" rows={[["Category", r.category_name], ["Asset tag", a?.asset_tag], ["Unit name", a?.equipment_name], ["Location", a?.location], ["Training required", r.requires_training ? "Yes" : "No"], ["Supervision", r.requires_supervision ? "Required" : "Not required"]]} />
            <Info title="Assignment" rows={[["Assigned at", a && fmt(a.assigned_at)], ["Status", a && <Status value={a.assignment_status} />], ["Supervisor", a?.supervisor_name], ["Check-out", a && fmt(a.checkout_time)], ["Return", a && fmt(a.return_time)]]} />
            <Info title="Usage record" rows={[["Start", a && fmt(a.usage_start_time)], ["End", a && fmt(a.usage_end_time)], ["Notes", a?.completion_notes]]} />
            <div className="panel"><h3>Condition records (Before / After Use)</h3>
              <Table heads={["Stage", "Status", "Notes", "By"]} rows={r.conditions.map(c => [c.condition_stage, <Status value={c.condition_status} />, c.notes || "—", c.recorded_by_name])} empty="No condition records yet." /></div>
            <div className="panel"><div className="head2"><h3>Incidents</h3>{a && <Link className="sm btnlink" to={`/incidents/new?assignment=${a.assignment_id}`}>Report incident</Link>}</div>
              <Table heads={["Date", "Type", "Description", "Status"]} rows={r.incidents.map(i => [fmt(i.incident_date), i.incident_type, i.description, <Status value={i.incident_status} />])} empty="No incidents reported." /></div>
          </div>
          <div className="toolbar">
            <Link className="ghost btnlink" to="/requests">← Back to list</Link>
            {pending && <><Link className="primary btnlink" style={{ marginLeft: 0 }} to={`/requests/${r.request_id}/edit`}>Edit</Link><button className="ghost" onClick={() => setAsk(true)}>Delete</button><span className="muted">Edit / Delete only while Pending</span></>}
          </div>
          <ConfirmDialog open={ask} text={`Delete request #${r.request_id} (${r.category_name})? This cannot be undone.`} onYes={remove} onNo={() => setAsk(false)} />
        </>
      );
    }}</Load>
  );
}
