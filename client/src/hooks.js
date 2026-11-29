import { useCallback, useEffect, useState } from "react";

// Run an API call and keep { data, error, loading }. reload() runs it again.
export function useLoad(fn, deps = []) {
  const [s, setS] = useState({ data: null, error: "", loading: true });
  const reload = useCallback(() => {
    fn().then(data => setS({ data, error: "", loading: false }))
      .catch(e => setS(p => ({ data: p.data, error: e.error || "Something went wrong.", loading: false })));
  }, deps); // eslint-disable-line
  useEffect(reload, [reload]);
  return { ...s, reload };
}

export function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => { const t = setTimeout(() => setV(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export const fmt = v => (v ? new Date(v).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" }) : "—");
export const when = r => `${r.request_date} ${r.requested_start}–${r.requested_end}`;
