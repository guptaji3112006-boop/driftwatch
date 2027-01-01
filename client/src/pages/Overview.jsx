import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AlertCard from "../AlertCard.jsx";
import { apiFetch } from "../api.js";
import { card } from "../ui.js";

function Overview({ events, loaded, projectId, environment }) {
  const key = `${projectId}:${environment}`;
  const [totals, setTotals] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    const load = () =>
      apiFetch(`/api/drift-stats?projectId=${projectId}&environment=${environment}`)
        .then((res) => (res.ok ? res.json() : Promise.reject()))
        .then((data) => {
          if (!active) return;
          setTotals({ key, ...data });
          setFailed(false);
        })
        .catch(() => active && setFailed(true));

    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [projectId, environment, key]);

  // Never show totals from another project or environment
  const current = totals?.key === key ? totals : null;
  const show = (value) => (current ? value : "–");
  const stats = [
    ["Open alerts", show(current?.openAlerts), "text-slate-900"],
    ["Open breaking changes", show(current?.openBreakingChanges), "text-red-600"],
    ["Endpoints with alerts", show(current?.endpointsWithAlerts), "text-indigo-600"],
  ];

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-sm text-slate-500">Totals cover every open alert in this project and environment.</p>
      </div>
      {failed && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">Could not load the totals. Retrying automatically.</p>}
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, color]) => (
          <article key={label} className={card}>
            <h2 className="text-sm text-slate-600">{label}</h2>
            <p className={`text-3xl tabular-nums ${color}`}>{value}</p>
          </article>
        ))}
      </section>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Recent changes</h2>
        <Link to="/changes" className="text-sm text-indigo-600">View all</Link>
      </div>
      {events.slice(0, 3).map((event) => (
        <AlertCard key={event._id} event={event} projectId={projectId} environment={environment} />
      ))}
      {loaded && events.length === 0 && <div className={card}>No drift detected yet.</div>}
    </>
  );
}

export default Overview;
