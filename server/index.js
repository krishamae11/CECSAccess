import express from "express";
import cors from "cors";
import "dotenv/config";
import { pool } from "./db.js";
import { auth, signToken, verifyPassword } from "./auth.js";
import { HttpError, bad, h } from "./helpers.js";
import requests from "./routes/requests.js";
import workflow from "./routes/workflow.js";

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

// Login: student number or staff number + password. Same generic error for both failures.
app.post("/api/login", h(async (req, res) => {
  const id = String(req.body.id ?? "").trim(), password = String(req.body.password ?? "");
  const errs = {};
  if (!id) errs.id = "Enter your ID.";
  if (!password) errs.password = "Enter your password.";
  if (Object.keys(errs).length) throw bad(errs);
  let user = null;
  const s = (await pool.query("SELECT student_id AS id, first_name || ' ' || last_name AS name, password_hash FROM student WHERE student_number = $1 AND student_status = 'Active'", [id])).rows[0];
  if (s && verifyPassword(password, s.password_hash)) user = { role: "student", id: s.id, name: s.name };
  else if (!s) {
    const t = (await pool.query("SELECT staff_id AS id, first_name || ' ' || last_name AS name, password_hash FROM staff WHERE staff_number = $1", [id])).rows[0];
    if (t && verifyPassword(password, t.password_hash)) user = { role: "staff", id: t.id, name: t.name };
  }
  if (!user) throw new HttpError(401, "Wrong ID or password");
  res.json({ token: signToken(user), user });
}));
app.get("/api/me", auth, (req, res) => res.json({ role: req.user.role, id: req.user.id, name: req.user.name }));

app.use("/api/requests", requests);   // major table: access_request (5 CRUD routes + staff review)
app.use("/api", workflow);            // lookups, assignments, incidents, units, maintenance, reports

// Run a normal server on your laptop; on Vercel, export the app instead
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
}
export default app;
