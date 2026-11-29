import { useEffect, useRef, useState } from "react";

export const Status = ({ value }) => <span className={"b " + String(value).toLowerCase().replace(/\W/g, "")}>{value}</span>;

// Loading / error / data states for a useLoad() result (FR8)
export function Load({ q, children }) {
  if (q.data === null && q.loading) return <p className="empty">Loading…</p>;
  if (q.data === null) return <div className="errbox" role="alert">{q.error} <button className="lnk" onClick={q.reload}>Retry</button></div>;
  return <>{q.error && <div className="errbox" role="alert">{q.error}</div>}{children(q.data)}</>;
}

export const Msg = ({ ok, error }) => (
  <>
    {ok && <div className="okmsg" role="status">{ok}</div>}
    {error && <div className="errbox" role="alert">{error}</div>}
  </>
);

export function Table({ heads, rows, empty }) {
  if (!rows.length) return <p className="empty">{empty}</p>;
  return (
    <table>
      <thead><tr>{heads.map(x => <th key={x}>{x}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
    </table>
  );
}

export function Field({ name, label, required, error, children }) {
  return (
    <label htmlFor={name}>{label}{required && " *"}
      {children}
      {error && <div className="fe" id={name + "-error"} role="alert">! {error}</div>}
    </label>
  );
}

export function ConfirmDialog({ open, title = "Delete request", text, onYes, onNo }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onNo(); }}>
      <h3>{title}</h3><p>{text}</p>
      <div className="actions"><button className="ghost" onClick={onNo}>Cancel</button><button className="primary" onClick={onYes}>Delete</button></div>
    </dialog>
  );
}

// onSubmit(data) returns an error string to keep the dialog open, or nothing to finish
export function FormDialog({ open, title, submitLabel = "Save", onClose, onSubmit, children }) {
  const ref = useRef(null);
  const [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  useEffect(() => { const d = ref.current; if (open && !d.open) { setErr(""); d.showModal(); } if (!open && d.open) d.close(); }, [open]);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setErr("");
    try { const msg = await onSubmit(Object.fromEntries(new FormData(e.target))); if (msg) setErr(msg); }
    catch (x) { setErr(x.errors ? x.errors.join(" ") : x.error || "Could not save."); }
    setBusy(false);
  }
  return (
    <dialog ref={ref} onCancel={e => { e.preventDefault(); onClose(); }}>
      <form onSubmit={submit} noValidate>
        <h3>{title}</h3>{open && children}
        <p className="err" role="alert">{err}</p>
        <div className="actions"><button type="button" className="ghost" onClick={onClose}>Cancel</button><button className="primary" disabled={busy}>{submitLabel}</button></div>
      </form>
    </dialog>
  );
}
export const firstError = errs => Object.values(errs).join(" ");
