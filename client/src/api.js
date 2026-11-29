// All fetch calls live here. Online: VITE_API_URL is the Vercel API. Locally: your laptop's Express.
const API = (import.meta.env.VITE_API_URL || "http://localhost:3000") + "/api";
let token = localStorage.getItem("cecs_token");
export const setToken = t => { token = t; t ? localStorage.setItem("cecs_token", t) : localStorage.removeItem("cecs_token"); };

async function call(path, options = {}) {
  let res;
  try {
    res = await fetch(API + path, { ...options, headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) } });
  } catch {
    throw { error: "Cannot reach the server. Please try again." };
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && path !== "/login") { setToken(null); window.dispatchEvent(new Event("cecs-logout")); }
  if (!res.ok) throw { status: res.status, ...data };
  return data;
}
const send = (method, path, body) => call(path, { method, body: body ? JSON.stringify(body) : undefined });

export const api = {
  login: body => send("POST", "/login", body),
  // access_request (major table)
  requests: params => call("/requests" + (params && Object.keys(params).length ? "?" + new URLSearchParams(params) : "")),
  request: id => call(`/requests/${id}`),
  createRequest: body => send("POST", "/requests", body),
  updateRequest: (id, body) => send("PUT", `/requests/${id}`, body),
  deleteRequest: id => send("DELETE", `/requests/${id}`),
  review: (id, body) => send("POST", `/requests/${id}/review`, body),
  // lookups
  categories: () => call("/categories"),
  staff: () => call("/staff"),
  // workflow
  assignments: () => call("/assignments"),
  ready: () => call("/assignments/ready"),
  assign: body => send("POST", "/assignments", body),
  checkout: (id, body) => send("POST", `/assignments/${id}/checkout`, body),
  complete: (id, body) => send("POST", `/assignments/${id}/complete`, body),
  returnUnit: (id, body) => send("POST", `/assignments/${id}/return`, body),
  incidents: () => call("/incidents"),
  reportIncident: body => send("POST", "/incidents", body),
  setIncident: (id, status) => send("PUT", `/incidents/${id}`, { incident_status: status }),
  units: () => call("/units"),
  maintenance: () => call("/maintenance"),
  sendMaintenance: (id, body) => send("POST", `/units/${id}/maintenance`, body),
  makeAvailable: id => send("POST", `/units/${id}/available`),
  reports: () => call("/reports"),
};
