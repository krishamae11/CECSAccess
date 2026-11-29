import crypto from "crypto";

const secret = () => process.env.SESSION_SECRET || "dev-only-secret-change-me";
const sign = body => crypto.createHmac("sha256", secret()).update(body).digest("base64url");

// stored format: scrypt$<salt hex>$<hash hex>
export function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored).split("$");
  if (!salt || !hash) return false;
  const a = crypto.scryptSync(password, Buffer.from(salt, "hex"), 64), b = Buffer.from(hash, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function signToken(user) {
  const body = Buffer.from(JSON.stringify({ ...user, exp: Date.now() + 8 * 3600 * 1000 })).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function auth(req, res, next) {
  const [body, sig] = (req.headers.authorization || "").replace("Bearer ", "").split(".");
  try {
    if (!body || !sig || sig.length !== sign(body).length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(body)))) throw new Error("bad token");
    const user = JSON.parse(Buffer.from(body, "base64url").toString());
    if (user.exp < Date.now()) throw new Error("expired");
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "Please log in to continue" });
  }
}

export const only = role => (req, res, next) =>
  req.user.role === role ? next() : res.status(403).json({ error: "You do not have access to this page" });
