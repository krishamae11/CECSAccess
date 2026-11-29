import { api } from "../../api.js";
import { Load, Table } from "../../components.jsx";
import { useLoad } from "../../hooks.js";

export default function Reports() {
  const q = useLoad(() => api.reports(), []);
  return (
    <div className="panel"><h3>Usage, reservation, incident and maintenance summary</h3>
      <Load q={q}>{rows => (
        <Table heads={["Category", "Requests", "Approved", "Rejected", "Usage records", "Incidents", "Maintenance"]}
          rows={rows.map(r => [r.category_name, r.requests, r.approved, r.rejected, r.usage_records, r.incidents, r.maintenance])} empty="No categories assigned to you." />
      )}</Load>
    </div>
  );
}
