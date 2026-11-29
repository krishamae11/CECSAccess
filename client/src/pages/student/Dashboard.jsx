import { Link } from "react-router-dom";
import { api } from "../../api.js";
import { Load, Status, Table } from "../../components.jsx";
import { useAuth } from "../../auth.jsx";
import { useLoad } from "../../hooks.js";

export default function Dashboard() {
  const { user } = useAuth();
  const q = useLoad(() => Promise.all([api.requests(), api.assignments(), api.incidents(), api.categories()]), []);
  return (
    <Load q={q}>{([reqs, asg, inc, cats]) => {
      const n = s => reqs.filter(r => r.request_status === s).length;
      const ready = asg.find(a => a.assignment_status === "Assigned");
      return (
        <>
          <div className="banner head2">
            <div><h2>Welcome, {user.name.split(" ").slice(0, 2).join(" ")}</h2>
              <p>{ready ? `Your ${ready.asset_tag} is assigned. Pick it up from staff to begin.` : "Request college equipment for your activities and track every step here."}</p></div>
            <Link className="primary btnlink" to="/requests/new">Request Equipment</Link>
          </div>
          <div className="stats">
            <div className="stat"><b>{n("Pending")}</b>Pending requests</div>
            <div className="stat"><b>{n("Approved")}</b>Approved requests</div>
            <div className="stat"><b>{asg.filter(a => a.assignment_status === "In use").length}</b>Equipment in use</div>
            <div className="stat"><b>{inc.filter(i => i.incident_status !== "Resolved").length}</b>Open incidents</div>
          </div>
          <div className="layout">
            <div className="panel">
              <div className="head2"><h3>Recent requests</h3><Link className="lnk" to="/requests">View all</Link></div>
              <Table heads={["Category", "Purpose", "Date", "Status"]} rows={reqs.slice(0, 4).map(r => [r.category_name, r.purpose, r.request_date, <Status value={r.request_status} />])} empty="No requests yet. Open Request Equipment to start." />
            </div>
            <div className="panel"><h3>Equipment availability</h3>
              <div className="avail">{cats.map(c => (
                <div key={c.category_id}><b>{c.category_name}</b><div className="muted">{c.available_units} of {c.total_units} available</div>
                  <div className="meter"><i style={{ width: `${c.total_units ? (c.available_units / c.total_units) * 100 : 0}%` }} /></div></div>
              ))}</div>
            </div>
          </div>
        </>
      );
    }}</Load>
  );
}
