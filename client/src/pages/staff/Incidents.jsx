import { useState } from "react";
import { api } from "../../api.js";
import { Load, Msg, Status, Table } from "../../components.jsx";
import { fmt, useLoad } from "../../hooks.js";

// Incidents: update status (Investigate, Resolve)
export default function Incidents() {
  const q = useLoad(() => api.incidents(), []);
  const [err, setErr] = useState("");
  async function set(i, status) {
    try { await api.setIncident(i.incident_id, status); setErr(""); q.reload(); }
    catch (e) { setErr(e.error || "Could not update the incident."); }
  }
  return (
    <div className="panel"><h3>Incident records</h3><Msg error={err} />
      <Load q={q}>{rows => (
        <Table heads={["Date", "Unit", "Student", "Type", "Description", "Status", "Action"]}
          rows={rows.map(i => [fmt(i.incident_date), i.asset_tag, i.student_name, i.incident_type, i.description, <Status value={i.incident_status} />,
            i.incident_status === "Reported" ? <button className="sm" onClick={() => set(i, "Investigating")}>Investigate</button>
              : i.incident_status === "Investigating" ? <button className="sm" onClick={() => set(i, "Resolved")}>Resolve</button> : "—"])}
          empty="No incidents reported." />
      )}</Load>
    </div>
  );
}
