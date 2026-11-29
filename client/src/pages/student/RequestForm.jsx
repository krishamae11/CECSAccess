import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../../api.js";
import { Field } from "../../components.jsx";
import { useAuth } from "../../auth.jsx";
import { fmt } from "../../hooks.js";
import { validateRequest } from "../../validate.js";

const FIELDS = ["category_id", "purpose", "request_date", "requested_start", "requested_end"];
const blank = () => ({ category_id: "", purpose: "", request_date: new Date().toLocaleDateString("en-CA"), requested_start: "09:00", requested_end: "11:00" });

// Request Equipment (create) and Edit request (update): same form, pre-filled when editing
export default function RequestForm() {
  const { id } = useParams(), nav = useNavigate(), { user } = useAuth();
  const [f, setF] = useState(blank), [errs, setErrs] = useState({}), [top, setTop] = useState([]);
  const [cats, setCats] = useState([]), [state, setState] = useState("loading"), [saving, setSaving] = useState(false);

  useEffect(() => {
    setState("loading");
    Promise.all([api.categories(), id ? api.request(id) : null]).then(([c, rec]) => {
      setCats(c);
      if (rec) {
        if (rec.request_status !== "Pending") return setState("locked");
        setF(Object.fromEntries(FIELDS.map(k => [k, rec[k] ?? ""])));
      }
      setState("ready");
    }).catch(e => setState(e.status === 404 ? "notfound" : "error"));
  }, [id]);

  const set = e => setF({ ...f, [e.target.name]: e.target.value });
  const p = k => ({ id: k, name: k, value: f[k], onChange: set, className: errs[k] ? "bad" : "", "aria-invalid": !!errs[k], "aria-describedby": errs[k] ? k + "-error" : undefined });

  async function submit(e) {
    e.preventDefault();
    const v = validateRequest(f);
    setErrs(v); setTop([]);
    if (Object.keys(v).length) return;
    setSaving(true);
    try {
      const saved = id ? await api.updateRequest(id, f) : await api.createRequest(f);
      nav("/requests", { state: { msg: id ? `Request #${saved.request_id} updated.` : `Submitted! Request #${saved.request_id} is now Pending review.` } });
    } catch (x) { setTop(x.errors || [x.error || "Could not save the request."]); }
    setSaving(false);
  }

  if (state === "loading") return <p className="empty">Loading form…</p>;
  if (state === "notfound") return <div className="emptybox"><h3>Request not found.</h3><Link className="ghost btnlink" to="/requests">← Back to list</Link></div>;
  if (state === "locked") return <div className="emptybox"><h3>Only Pending requests can be edited.</h3><Link className="ghost btnlink" to={`/requests/${id}`}>View request</Link></div>;
  if (state === "error") return <div className="errbox" role="alert">Could not load the form. Check your connection and refresh.</div>;

  const cat = cats.find(c => String(c.category_id) === String(f.category_id));
  const hint = !cat ? "Choose a category to see its access rules."
    : cat.needs_supervision ? `Notice: a supervising staff member is required${cat.requires_training && !cat.requires_supervision ? ` (no valid ${cat.qualification_name} on record)` : ""}.`
    : cat.requires_training ? `Requires training: ${cat.qualification_name} (valid). You can use this independently.`
    : "Independent access. No special qualification needed.";
  return (
    <>
      <div className="head2"><h2>{id ? `Edit Request #${id}` : "New Request"}</h2></div>
      <form className="layout" onSubmit={submit} noValidate>
        <div className="panel">
          {top.length > 0 && <div className="errbox" role="alert">Please fix the highlighted fields<ul>{top.map(t => <li key={t}>{t}</li>)}</ul></div>}
          <Field name="category_id" label="Equipment category" required error={errs.category_id}>
            <select {...p("category_id")}><option value="">Select a category</option>{cats.map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}</select>
          </Field>
          <div className="note">{hint}</div>
          <Field name="purpose" label="Purpose" required error={errs.purpose}><textarea rows="3" placeholder="What will you use it for?" {...p("purpose")} /></Field>
          <Field name="request_date" label="Date needed" required error={errs.request_date}><input type="date" {...p("request_date")} /></Field>
          <div className="row">
            <Field name="requested_start" label="Start time" required error={errs.requested_start}><input type="time" {...p("requested_start")} /></Field>
            <Field name="requested_end" label="End time" required error={errs.requested_end}><input type="time" {...p("requested_end")} /></Field>
          </div>
          <div className="toolbar"><button className="primary" disabled={saving}>{saving ? "Saving…" : "Save request"}</button><Link className="ghost btnlink" to={id ? `/requests/${id}` : "/requests"}>Cancel</Link></div>
        </div>
        <div>
          <div className="panel"><h3>Filled automatically</h3><dl className="kv"><dt>Student</dt><dd>{user.name}</dd><dt>Status</dt><dd>Pending</dd><dt>Submitted at</dt><dd>{fmt(new Date())}</dd></dl></div>
          <div className="panel"><h3>Legend</h3><p>* required field</p><p>Red border + message = error</p></div>
        </div>
      </form>
    </>
  );
}
