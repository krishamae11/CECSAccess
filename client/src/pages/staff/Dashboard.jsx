import { api } from "../../api.js";
import { Load, Status, Table } from "../../components.jsx";
import { useAuth } from "../../auth.jsx";
import { useLoad, when } from "../../hooks.js";

export default function Dashboard() {
  const { user } = useAuth();
  const q = useLoad(() => Promise.all([api.requests(), api.assignments(), api.units(), api.ready()]), []);
  return (
    <Load q={q}>{([reqs, asg, units, ready]) => (
      <>
        <div className="banner"><h2>Welcome, {user.name}</h2><p>You only see requests, equipment and incidents for the categories you manage.</p></div>
        <div className="stats">
          <div className="stat"><b>{reqs.filter(r => r.request_status === "Pending").length}</b>Requests to review</div>
          <div className="stat"><b>{ready.length}</b>Ready to assign</div>
          <div className="stat"><b>{asg.filter(a => a.assignment_status !== "Returned").length}</b>Active assignments</div>
          <div className="stat"><b>{units.filter(u => u.equipment_status === "Available").length}/{units.length}</b>Units available</div>
        </div>
        <div className="panel"><h3>Latest requests in your categories</h3>
          <Table heads={["ID", "Category", "Student", "Purpose", "Schedule", "Status"]} rows={reqs.slice(0, 5).map(r => [`#${r.request_id}`, r.category_name, r.student_name, r.purpose, when(r), <Status value={r.request_status} />])} empty="No requests yet." /></div>
      </>
    )}</Load>
  );
}
