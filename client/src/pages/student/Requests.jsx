import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api } from "../../api.js";
import { ConfirmDialog, Load, Msg, Status } from "../../components.jsx";
import { useDebounced, useLoad, when } from "../../hooks.js";
import { STATUSES } from "../../validate.js";

const NONE = { q: "", status: "", category_id: "" }, PER = 5;

function Actions({ r, onDelete }) {
  return r.request_status === "Pending"
    ? <><Link className="sm btnlink" to={`/requests/${r.request_id}/edit`}>Edit</Link><button className="sm no" onClick={() => onDelete(r)}>Delete</button></>
    : <Link className="sm btnlink" to={`/requests/${r.request_id}`}>View</Link>;
}

// My Request (list): search, filters, paging, empty states, Edit/Delete on Pending rows
export default function Requests() {
  const loc = useLocation(), nav = useNavigate();
  const [filters, setFilters] = useState(NONE), [page, setPage] = useState(1);
  const [ok, setOk] = useState(loc.state?.msg || ""), [err, setErr] = useState(""), [target, setTarget] = useState(null);
  const applied = useDebounced(filters);
  const cats = useLoad(() => api.categories(), []);
  const q = useLoad(() => api.requests(Object.fromEntries(Object.entries(applied).filter(([, v]) => v))), [applied]);
  useEffect(() => { if (loc.state?.msg) nav(loc.pathname, { replace: true, state: null }); }, []); // eslint-disable-line
  const set = e => { setFilters({ ...filters, [e.target.name]: e.target.value }); setPage(1); };

  async function confirmDelete() {
    const r = target; setTarget(null);
    try { await api.deleteRequest(r.request_id); setErr(""); setOk(`Request #${r.request_id} deleted.`); q.reload(); }
    catch (e) { setOk(""); setErr(e.error || "Could not delete the request."); }
  }

  const filtered = Object.values(filters).some(Boolean);
  return (
    <>
      <div className="head2"><h2>My Requests</h2></div>
      <Msg ok={ok} error={err} />
      <div className="toolbar">
        <label className="grow">Search<input name="q" value={filters.q} onChange={set} placeholder="Search purpose or category" /></label>
        <label>Status<select name="status" value={filters.status} onChange={set}><option value="">All statuses</option>{STATUSES.map(s => <option key={s}>{s}</option>)}</select></label>
        <label>Category<select name="category_id" value={filters.category_id} onChange={set}><option value="">All categories</option>{(cats.data || []).map(c => <option key={c.category_id} value={c.category_id}>{c.category_name}</option>)}</select></label>
        <Link className="primary btnlink" to="/requests/new">+ New request</Link>
      </div>
      <div className="panel">
        <Load q={q}>{rows => {
          if (!rows.length) return filtered
            ? <div className="emptybox"><h3>No requests match your filters.</h3><button className="ghost" onClick={() => setFilters(NONE)}>Clear filters</button></div>
            : <div className="emptybox"><h3>No requests yet.</h3><p>Request your first equipment.</p><Link className="primary btnlink" to="/requests/new">+ New request</Link></div>;
          const pages = Math.ceil(rows.length / PER), p = Math.min(page, pages), sl = rows.slice((p - 1) * PER, p * PER);
          const remark = r => r.remarks && <div className="rem">{r.remarks}</div>;
          return (
            <>
              <div className="tbl"><table>
                <thead><tr><th>ID</th><th>Category</th><th>Purpose</th><th>Schedule</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>{sl.map(r => (
                  <tr key={r.request_id}><td><Link className="lnk" to={`/requests/${r.request_id}`}>#{r.request_id}</Link></td><td>{r.category_name}</td><td>{r.purpose}</td><td>{when(r)}</td>
                    <td><Status value={r.request_status} />{remark(r)}</td><td><Actions r={r} onDelete={setTarget} /></td></tr>
                ))}</tbody>
              </table></div>
              <div className="cards">{sl.map(r => (
                <div className="rcard" key={r.request_id}><div className="top"><b>{r.category_name}</b><Status value={r.request_status} /></div>
                  <div>{r.purpose}</div><div className="muted">{when(r)}</div>{remark(r)}<div><Actions r={r} onDelete={setTarget} /></div></div>
              ))}</div>
              <div className="pager"><span>Showing {(p - 1) * PER + 1}–{(p - 1) * PER + sl.length} of {rows.length}</span>
                <div><button className="ghost" disabled={p <= 1} onClick={() => setPage(p - 1)}>‹ Prev</button><button className="ghost" disabled={p >= pages} onClick={() => setPage(p + 1)}>Next ›</button></div></div>
            </>
          );
        }}</Load>
      </div>
      <ConfirmDialog open={!!target} text={target ? `Delete request #${target.request_id} (${target.category_name})? This cannot be undone.` : ""} onYes={confirmDelete} onNo={() => setTarget(null)} />
    </>
  );
}
