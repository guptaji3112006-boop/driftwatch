import AlertReview from "./AlertReview.jsx";
import SchemaDiff from "./SchemaDiff.jsx";
import { arrayLocation, parentPath } from "./lib/schemaDiff.js";

const badge = {
  breaking: "bg-red-100 text-red-800",
  warning: "bg-amber-100 text-amber-800",
  "non-breaking": "bg-green-100 text-green-800",
};
const card = "rounded-xl border border-slate-200 bg-white p-6 shadow-sm";

function describe(c) {
  if (c.kind === "type_changed")
    return `type changed: ${c.before} → ${c.after}`;
  if (c.kind === "field_removed") return "field was removed";
  if (c.kind === "field_added") return "new field was added";
  if (c.kind === "became_nullable") return "became nullable";
  if (c.kind === "items_added") return "list items seen for the first time";
  return c.kind;
}

// Where the change sits, e.g. "inside $[] · in array $"
function locationText(c) {
  const parent = parentPath(c.path);
  const array = arrayLocation(c.path);
  return [parent ? `inside ${parent}` : "at the top level", array ? `in array ${array}` : null]
    .filter(Boolean)
    .join(" · ");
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

function AlertCard({ event, projectId, environment }) {
  return (
            <article className={card}>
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
                      <span className="block text-xs text-slate-500">
                        {locationText(c)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
              <SchemaDiff alert={event} projectId={projectId} environment={environment} />
              <AlertReview alert={event} projectId={projectId} environment={environment} />
            </article>
  );
}

export default AlertCard;
