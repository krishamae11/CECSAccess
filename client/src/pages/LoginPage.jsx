import { useState } from "react";
import { useAuth } from "../auth.jsx";

export default function LoginPage() {
  const { login } = useAuth();
  const [id, setId] = useState(""), [pw, setPw] = useState(""), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!id.trim() || !pw) return setErr("Enter your ID and password.");
    setBusy(true); setErr("");
    try { await login(id.trim(), pw); } catch (x) { setErr(x.errors ? x.errors.join(" ") : x.error || "Could not log in."); }
    setBusy(false);
  }
  return (
    <section id="login">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="logo big">CA</div>
        <h1>CECSAccess</h1>
        <p>College Equipment Access and Service Management System</p>
        <label htmlFor="id">ID<input id="id" value={id} onChange={e => setId(e.target.value)} autoComplete="username" placeholder="Student or staff ID" /></label>
        <label htmlFor="pw">Password<input id="pw" type="password" value={pw} onChange={e => setPw(e.target.value)} autoComplete="current-password" /></label>
        <p className="err" role="alert">{err}</p>
        <button className="primary wide" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
        <p className="muted demo">Demo logins<br />Student: 2026-0001 / student123<br />Staff: STF-001 or STF-002 / staff123</p>
      </form>
    </section>
  );
}
