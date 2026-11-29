import { useState } from "react";
import { api } from "../../api.js";
import { FormDialog, Load, Msg, Status, Table, firstError } from "../../components.jsx";
import { CONDITIONS, validateCondition } from "../../validate.js";
import { fmt, useLoad } from "../../hooks.js";

const Condition = () => (
  <>
    <label>Equipment condition *<select name="condition_status">{CONDITIONS.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>Notes<textarea name="notes" rows="2" /></label>
  </>
);

// Assignments: assign a unit, check out (Before Use condition), record return (After Use condition)
export default function Assignments() {
  const q = useLoad(() => Promise.all([api.ready(), api.assignments(), api.units(), api.staff()]), []);
  const [d, setD] = useState(null), [ok, setOk] = useState("");   // d = { type, item }
  const close = () => setD(null);
  const done = msg => { setD(null); setOk(msg); q.reload(); };

  const assign = units => async data => {
    if (!data.equipment_id) return "Choose a unit.";
    if (d.item.needs_supervision && !data.supervising_staff_id) return "Restricted equipment needs a supervising staff member.";
    await api.assign({ request_id: d.item.request_id, equipment_id: data.equipment_id, supervising_staff_id: data.supervising_staff_id || undefined });
    done(`Unit assigned to request #${d.item.request_id}.`);
  };
  const withCondition = (call, msg) => async data => {
    const errs = validateCondition(data);
    if (Object.keys(errs).length) return firstError(errs);
    await call(d.item.assignment_id, data); done(msg);
  };

  return (
    <>
      <Msg ok={ok} />
      <Load q={q}>{([ready, asg, units, staff]) => {
        const free = d?.type === "assign" ? units.filter(u => u.category_id === d.item.category_id && u.equipment_status === "Available") : [];
        return (
          <>
            <div className="panel"><h3>Approved requests ready for a unit</h3>
              <Table heads={["ID", "Student", "Category", "Schedule", "Supervision", "Action"]}
                rows={ready.map(r => [`#${r.request_id}`, r.student_name, r.category_name, `${r.request_date} ${r.requested_start}–${r.requested_end}`, r.needs_supervision ? <span className="b tag">Required</span> : "—",
                  <button className="sm" onClick={() => setD({ type: "assign", item: r })}>Assign unit</button>])} empty="Nothing waiting for assignment." /></div>
            <div className="panel"><h3>Assignments</h3>
              <Table heads={["Request", "Student", "Unit", "Supervisor", "Before use", "After use", "Status", "Action"]}
                rows={asg.map(a => [`#${a.request_id}`, a.student_name, a.asset_tag, a.supervisor_name || "—", a.before_condition ? <Status value={a.before_condition} /> : "—", a.after_condition ? <Status value={a.after_condition} /> : "—", <Status value={a.assignment_status} />,
                  a.assignment_status === "Assigned" ? <button className="sm" onClick={() => setD({ type: "checkout", item: a })}>Check out</button>
                    : ["In use", "Awaiting return"].includes(a.assignment_status) ? <button className="sm" onClick={() => setD({ type: "return", item: a })}>Record return</button> : fmt(a.return_time)])} empty="No assignments yet." /></div>

            <FormDialog key={"a" + d?.item?.request_id} open={d?.type === "assign"} title={`Assign unit · request #${d?.item?.request_id}`} submitLabel="Assign unit" onClose={close} onSubmit={assign(free)}>
              <label>Unit *<select name="equipment_id"><option value="">{free.length ? "Select a unit" : "No available units"}</option>{free.map(u => <option key={u.equipment_id} value={u.equipment_id}>{u.asset_tag} · {u.location}</option>)}</select></label>
              {d?.item?.needs_supervision && <><p className="note">Restricted equipment: a supervising staff member is required.</p>
                <label>Supervising staff *<select name="supervising_staff_id"><option value="">Select staff</option>{staff.map(s => <option key={s.staff_id} value={s.staff_id}>{s.full_name}</option>)}</select></label></>}
            </FormDialog>
            <FormDialog key={"c" + d?.item?.assignment_id} open={d?.type === "checkout"} title="Check out · Before Use condition" submitLabel="Record and check out" onClose={close} onSubmit={withCondition(api.checkout, "Equipment checked out.")}><Condition /></FormDialog>
            <FormDialog key={"r" + d?.item?.assignment_id} open={d?.type === "return"} title="Return · After Use condition" submitLabel="Record return" onClose={close} onSubmit={withCondition(api.returnUnit, "Return recorded.")}><Condition /></FormDialog>
          </>
        );
      }}</Load>
    </>
  );
}
