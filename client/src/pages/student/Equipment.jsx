import { api } from "../../api.js";
import { Load, Table } from "../../components.jsx";
import { useLoad } from "../../hooks.js";

export default function Equipment() {
  const q = useLoad(() => api.categories(), []);
  return (
    <Load q={q}>{cats => (
      <div className="panel"><h3>Equipment availability</h3>
        <Table heads={["Category", "Managed by", "Available units", "Access rules"]}
          rows={cats.map(c => [c.category_name, c.managed_by, `${c.available_units} of ${c.total_units}`,
            <>{c.requires_training && <span className="b tag">Training: {c.qualification_name}</span>} {c.requires_supervision && <span className="b tag">Supervision required</span>}{!c.requires_training && !c.requires_supervision && "—"}</>])}
          empty="No equipment categories yet." />
      </div>
    )}</Load>
  );
}
