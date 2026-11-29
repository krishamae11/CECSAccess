import { pool } from "./db.js";

export class HttpError extends Error {
  constructor(status, message, errors) { super(message); this.status = status; this.errors = errors; }
}
export const bad = errs => new HttpError(400, "Please fix the highlighted fields", Object.values(errs));

// Wrap a route: HttpError → its status; anything else → generic 500, details only in the log (SR5)
export const h = fn => async (req, res) => {
  try { await fn(req, res); }
  catch (err) {
    if (err instanceof HttpError) return res.status(err.status).json({ error: err.message, ...(err.errors ? { errors: err.errors } : {}) });
    console.error(err);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
};

export async function tx(fn) {
  const c = await pool.connect();
  try { await c.query("BEGIN"); const out = await fn(c); await c.query("COMMIT"); return out; }
  catch (err) { await c.query("ROLLBACK"); throw err; }
  finally { c.release(); }
}

export const checkId = id => { if (!/^[1-9]\d*$/.test(id)) throw new HttpError(404, "Not found"); }; // SR6
