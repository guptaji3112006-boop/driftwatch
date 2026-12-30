import { useEffect, useState } from "react";
import { apiFetch } from "./api.js";

function Endpoints({ projectId, environment }) {
  const [rows, setRows] = useState([]);

  useEffect(() => {
    if (!projectId) return;

    const load = () =>
      apiFetch(`/api/endpoints?projectId=${projectId}&environment=${environment}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then(setRows)
        .catch(() => {});

    load();
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [projectId, environment]);

  return (
    <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 font-semibold">Endpoints</h2>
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
                {row.method} {row.path}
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
      {rows.length === 0 && (
        <p className="pt-3 text-sm text-slate-500">No calls recorded yet.</p>
      )}
    </section>
  );
}

export default Endpoints;