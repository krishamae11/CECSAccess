import { useState } from "react";
import { api } from "../../api.js";
import { FormDialog, Load, Msg, Status, Table, firstError } from "../../components.jsx";
import { useLoad } from "../../hooks.js";
import { MAINT_TYPES, validateMaintenance } from "../../validate.js";

// Equipment (units + maintenance records): send to maintenance, mark available
export default function Units() {
  const q = useLoad(() => Promise.all([api.units(), api.maintenance()]), []);
  const [target, setTarget] = useState(null), [ok, setOk] = useState(""), [err, setErr] = useState("");

  async function send(data) {
    const errs = validateMaintenance(data);
    if (Object.keys(errs).length) return firstError(errs);
    await api.sendMaintenance(target.equipment_id, data);
    setOk(`${target.asset_tag} sent to maintenance.`); setTarget(null); q.reload();
  }
  async function available(u) {
    try { await api.makeAvailable(u.equipment_id); setErr(""); setOk(`${u.asset_tag} is available again.`); q.reload(); }
    catch (e) { setOk(""); setErr(e.error || "Could not update the unit."); }
  }
  return (
    <>
      <Msg ok={ok} error={err} />
      <Load q={q}>{([units, mnt]) => (
        <>
          <div className="panel"><h3>Equipment units</h3>
            <Table heads={["Asset tag", "Name", "Category", "Location", "Status", "Action"]}
              rows={units.map(u => [u.asset_tag, u.equipment_name, u.category_name, u.location, <Status value={u.equipment_status} />,
                u.equipment_status === "Available" ? <button className="sm no" onClick={() => setTarget(u)}>Send to maintenance</button>
                  : u.equipment_status === "Maintenance" ? <button className="sm" onClick={() => available(u)}>Mark available</button> : "In assignment"])} empty="No equipment units." /></div>
          <div className="panel"><h3>Maintenance records</h3>
            <Table heads={["Date", "Unit", "Type", "Details", "Handled by", "Status"]} rows={mnt.map(m => [m.maintenance_date, m.asset_tag, m.maintenance_type, m.details || "—", m.handled_by_name, <Status value={m.maintenance_status} />])} empty="No maintenance records." /></div>
        </>
      )}</Load>
      <FormDialog key={target?.equipment_id} open={!!target} title={`Send ${target?.asset_tag} to maintenance`} submitLabel="Send" onClose={() => setTarget(null)} onSubmit={send}>
        <label>Type *<select name="maintenance_type">{MAINT_TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
        <label>Details<textarea name="details" rows="2" /></label>
      </FormDialog>
    </>
  );
}
