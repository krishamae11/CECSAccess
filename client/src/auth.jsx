import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setToken } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => { try { return JSON.parse(localStorage.getItem("cecs_user")); } catch { return null; } });
  const logout = useCallback(() => { setToken(null); localStorage.removeItem("cecs_user"); setUser(null); }, []);
  useEffect(() => { window.addEventListener("cecs-logout", logout); return () => window.removeEventListener("cecs-logout", logout); }, [logout]);
  async function login(id, password) {
    const r = await api.login({ id, password });
    setToken(r.token); localStorage.setItem("cecs_user", JSON.stringify(r.user)); setUser(r.user);
  }
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>;
}
