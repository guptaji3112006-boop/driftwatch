import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "./api.js";

function Endpoints({ projectId, environment }) {
  // Remembers which project the data belongs to, so old rows are never shown
  const [data, setData] = useState({ key: "", rows: null, failed: false });
  const key = `${projectId}:${environment}`;
  const current = data.key === key ? data : { rows: null, failed: false };
  const rows = current.rows || [];

  useEffect(() => {
    if (!projectId) return;

    const load = () =>
      apiFetch(`/api/endpoints?projectId=${projectId}&environment=${environment}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((list) => setData({ key, rows: list, failed: false }))
        // Keep the last good rows and say that they may be old
        .catch(() =>
          setData((old) => ({ key, rows: old.key === key ? old.rows : null, failed: true })),
        );

    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [projectId, environment, key]);

  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 font-semibold">Endpoints</h2>
      {current.failed && (
        <p role="alert" className="mb-3 rounded-lg bg-red-100 p-3 text-sm text-red-800">
          Could not load endpoints. Retrying automatically.
        </p>
      )}
      <table className="w-full text-left text-sm">
        <thead className="text-slate-500">
          <tr>
            <th className="py-2">Route</th>
            <th>Calls</th>
            <th>Last called</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {rows.map((row) => (
            <tr key={row._id}>
              <td className="py-2 font-mono">
                <Link
                  className="text-indigo-700 hover:underline"
                  to={`/endpoint?${new URLSearchParams({ method: row.method, path: row.path })}`}
                >
                  {row.method} {row.path}
                </Link>
              </td>
              <td>{row.hits}</td>
              <td>{new Date(row.lastSeen).toLocaleString()}</td>
              <td>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${row.unused ? "bg-amber-100 text-amber-800" : "bg-green-100 text-green-800"}`}
                >
                  {row.unused ? "Unused" : "Active"}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {projectId && !current.rows && !current.failed && (
        <p role="status" className="pt-3 text-sm text-slate-500">Loading endpoints…</p>
      )}
      {current.rows?.length === 0 && (
        <p className="pt-3 text-sm text-slate-500">No calls recorded yet.</p>
      )}
    </section>
  );
}

export default Endpoints;