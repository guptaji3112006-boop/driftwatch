import { useCallback, useEffect, useState } from "react";
import Endpoints from "./Endpoints.jsx";
import { apiFetch } from "./api.js";
import Projects from "./Projects.jsx";
import AlertReview from "./AlertReview.jsx";

const badge = {
  breaking: "bg-red-100 text-red-800",
  warning: "bg-amber-100 text-amber-800",
  "non-breaking": "bg-green-100 text-green-800",
};
const card = "rounded-xl border border-slate-200 bg-white p-6 shadow-sm";
const control =
  "rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm shadow-sm focus:border-indigo-600 focus:outline-none focus:ring-2 focus:ring-indigo-600/20";
const heading = { fontFamily: "Alatsi, sans-serif" };

function describe(c) {
  if (c.kind === "type_changed")
    return `type changed: ${c.before} → ${c.after}`;
  if (c.kind === "field_removed") return "field was removed";
  if (c.kind === "field_added") return "new field was added";
  if (c.kind === "became_nullable") return "became nullable";
  if (c.kind === "items_added") return "list items seen for the first time";
  return c.kind;
}

function timeAgo(date) {
  const minutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(date)) / 60000),
  );
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h ago`;
  return `${Math.floor(minutes / 1440)}d ago`;
}

function App() {
  const [events, setEvents] = useState([]);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("all");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState("");
  const [projectId, setProjectId] = useState("");
  const [environment, setEnvironment] = useState("production");

  // Clear the old project's alerts as soon as another one is chosen
  const selectProject = useCallback((id) => {
    setProjectId(id);
    setEvents([]);
    setLoaded(false);
  }, []);

  const selectEnvironment = useCallback((name) => {
    setEnvironment(name);
    setEvents([]);
    setLoaded(false);
  }, []);

  useEffect(() => {
    if (!projectId) return;
    let active = true;

    const load = () =>
      apiFetch(`/api/drift-events?projectId=${projectId}&environment=${environment}`)
        .then((res) => {
          if (!res.ok) throw new Error("Could not load events");
          return res.json();
        })
        .then((data) => {
          if (!active) return;
          setEvents(data);
          setLoaded(true);
          setError("");
        })
        .catch(() => setError("Cannot reach the DriftWatch server"));

    load();
    const timer = setInterval(load, 3000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [projectId, environment]);

  const stats = [
    [
      "Open alerts",
      events.filter((e) => e.status === "open").length,
      "text-slate-900",
    ],
    [
      "Open breaking changes",
      events
        .filter((e) => e.status === "open")
        .flatMap((e) => e.changes)
        .filter((c) => c.severity === "breaking").length,
      "text-red-600",
    ],
    [
      "Endpoints with alerts",
      new Set(events.map((e) => `${e.method} ${e.path}`)).size,
      "text-indigo-600",
    ],
  ];

  const shown = events
    .filter((e) =>
      `${e.method} ${e.path}`
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
    )
    .map((e) => ({
      ...e,
      changes: e.changes.filter(
        (c) => severity === "all" || c.severity === severity,
      ),
    }))
    .filter((e) => e.changes.length > 0);

  return (
    <div
      className="min-h-screen bg-slate-100 text-slate-900"
      style={{ fontFamily: '"Instrument Sans", sans-serif' }}
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl" style={heading}>
              DriftWatch
            </h1>
            <p className="text-sm text-slate-600">API changes, detected live</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${error ? badge.breaking : badge["non-breaking"]}`}
          >
            ● {error ? "Offline" : "Live"}
          </span>
        </header>

        <section className="grid gap-4 sm:grid-cols-3">
          {stats.map(([label, value, color]) => (
            <article key={label} className={card}>
              <h2 className="text-sm text-slate-600">{label}</h2>
              <p className={`text-3xl tabular-nums ${color}`} style={heading}>
                {value}
              </p>
            </article>
          ))}
        </section>

        <section className="flex flex-col gap-3 sm:flex-row">
          <input
            type="search"
            aria-label="Search endpoint"
            placeholder="Search endpoint..."
            className={`${control} flex-1`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Filter by severity"
            className={`${control} sm:w-44`}
            value={severity}
            onChange={(e) => setSeverity(e.target.value)}
          >
            <option value="all">All</option>
            <option value="breaking">Breaking</option>
            <option value="warning">Warning</option>
            <option value="non-breaking">Non-breaking</option>
          </select>
          <button
            type="button"
            className={`${control} font-medium hover:bg-slate-50`}
            onClick={() => {
              setSearch("");
              setSeverity("all");
            }}
          >
            Clear
          </button>
        </section>
        
        <Projects
          selected={projectId}
          onSelect={selectProject}
          environment={environment}
          onEnvironment={selectEnvironment}
        />
        <Endpoints key={`${projectId}-${environment}`} projectId={projectId} environment={environment} />

        <main className="flex flex-col gap-4">
          {error && (
            <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
              {error}
            </p>
          )}

          {shown.map((event) => (
            <article key={event._id} className={card}>
              <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2 font-mono text-sm">
                  <span className="rounded-md bg-indigo-50 px-2 py-1 text-indigo-800">
                    {event.method}
                  </span>
                  <h3 className="font-medium">{event.path}</h3>
                </div>
                <time
                  className="font-mono text-xs text-slate-500"
                  title={new Date(event.lastSeenAt).toLocaleString()}
                >
                  {timeAgo(event.lastSeenAt)}
                </time>
              </header>
              <ul className="divide-y divide-slate-200">
                {event.changes.map((c, i) => (
                  <li
                    key={i}
                    className="flex flex-col gap-2 pt-3 pb-1 sm:flex-row sm:items-center sm:gap-4"
                  >
                    <div className="sm:w-32">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${badge[c.severity]}`}
                      >
                        {c.severity}
                      </span>
                    </div>
                    <code className="text-sm sm:w-36">{c.path}</code>
                    <span className="text-sm text-slate-600">
                      {describe(c)}
                    </span>
                  </li>
                ))}
              </ul>
              <AlertReview alert={event} projectId={projectId} environment={environment} />
            </article>
          ))}

          {loaded && !error && shown.length === 0 && (
            <div className={`${card} text-center text-sm text-slate-600`}>
              {events.length === 0
                ? "No drift detected yet."
                : "No events match your filters."}
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;