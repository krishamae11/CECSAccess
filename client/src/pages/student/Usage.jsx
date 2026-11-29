import { useState } from "react";
import { api } from "../../api.js";
import { FormDialog, Load, Msg, Status, Table, firstError } from "../../components.jsx";
import { fmt, useLoad } from "../../hooks.js";
import { validateNotes } from "../../validate.js";

// My Usage: assigned equipment, with the Complete usage dialog
export default function Usage() {
  const q = useLoad(() => api.assignments(), []);
  const [target, setTarget] = useState(null), [ok, setOk] = useState("");

  async function complete(data) {
    const errs = validateNotes(data);
    if (Object.keys(errs).length) return firstError(errs);
    await api.complete(target.assignment_id, data);
    setTarget(null); setOk("Usage completed. Please return the equipment to staff."); q.reload();
  }
  return (
    <>
      <Msg ok={ok} />
      <div className="panel"><h3>My assigned equipment and usage</h3>
        <Load q={q}>{rows => (
          <Table heads={["Request", "Unit", "Supervisor", "Status", "Checked out", "Usage ended", "Action"]}
            rows={rows.map(a => [`#${a.request_id}`, `${a.asset_tag} · ${a.location}`, a.supervisor_name || "—", <Status value={a.assignment_status} />, fmt(a.checkout_time), fmt(a.usage_end_time),
              a.assignment_status === "In use" ? <button className="sm" onClick={() => setTarget(a)}>Complete usage</button> : a.assignment_status === "Assigned" ? "Pick up from staff" : "—"])}
            empty="No assigned equipment yet." />
        )}</Load>
      </div>
      <FormDialog key={target?.assignment_id} open={!!target} title="Complete usage" submitLabel="Complete usage" onClose={() => setTarget(null)} onSubmit={complete}>
        <label>Completion notes<textarea name="notes" rows="3" placeholder="Anything staff should know?" /></label>
      </FormDialog>
    </>
  );
}
