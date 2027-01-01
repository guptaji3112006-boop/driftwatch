import { useState } from "react";
import { apiFetch } from "./api.js";
import { arrayLocation, diffSchemas, parentPath, summarise } from "./lib/schemaDiff.js";

// Green = added, red = removed, amber = modified
const rowTone = {
  added: "bg-green-50 text-green-900",
  removed: "bg-red-50 text-red-900",
  modified: "bg-amber-50 text-amber-900",
  same: "text-slate-500",
};
const statusLabel = { added: "Added", removed: "Removed", modified: "Modified", same: "Unchanged" };

function SchemaDiff({ alert, projectId, environment }) {
  const [open, setOpen] = useState(false);
  const [showSame, setShowSame] = useState(false);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (!next || detail) return;
    setError("");
    try {
      const res = await apiFetch(
        `/api/drift-events/${alert._id}/detail?projectId=${projectId}&environment=${environment}`,
      );
      if (!res.ok) throw new Error("load failed");
      setDetail(await res.json());
    } catch {
      setError("Could not load the schema comparison. Try again.");
    }
  }

  const rows =
    detail?.approvedSchema && detail?.observedSchema
      ? diffSchemas(detail.approvedSchema, detail.observedSchema)
      : null;
  const shown = rows?.filter((r) => showSame || r.status !== "same") || [];
  const counts = rows ? summarise(rows) : null;

  return (
    <div className="mt-3">
      <button
        type="button"
        aria-expanded={open}
        onClick={toggle}
        className="text-sm font-semibold text-indigo-700 hover:underline"
      >
        {open ? "Hide schema comparison" : "Show schema comparison"}
      </button>

      {open && (
        <div className="mt-3 rounded-lg border border-slate-200 p-3 text-sm">
          {error && <p role="alert" className="text-red-700">{error}</p>}
          {!detail && !error && <p role="status" className="text-slate-500">Loading…</p>}
          {detail && !rows && (
            <p className="text-slate-500">No comparison is available for this alert.</p>
          )}
          {rows && (
            <>
              <p className="mb-2 text-slate-600">
                {counts.added} added · {counts.removed} removed · {counts.modified} modified
              </p>
              <label className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                <input type="checkbox" checked={showSame} onChange={(e) => setShowSame(e.target.checked)} />
                Show unchanged fields
              </label>
              {shown.length === 0 ? (
                <p className="text-slate-500">No differences in the fields that are shown.</p>
              ) : (
                <table className="w-full table-fixed text-left">
                  <thead className="text-xs text-slate-500">
                    <tr>
                      <th className="w-1/2 py-1">Path</th>
                      <th className="py-1">Approved</th>
                      <th className="py-1">Observed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((r) => {
                      const parent = parentPath(r.path);
                      const array = arrayLocation(r.path);
                      return (
                        <tr key={r.path} className={rowTone[r.status]}>
                          <td className="py-1 pr-2 align-top">
                            <code className="break-all">{r.path}</code>
                            <span className="block text-xs">
                              {statusLabel[r.status]}
                              {parent ? ` · inside ${parent}` : ""}
                              {array ? ` · array ${array}` : ""}
                            </span>
                          </td>
                          <td className="py-1 align-top font-mono">{r.before ?? "—"}</td>
                          <td className="py-1 align-top font-mono">{r.after ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}

export default SchemaDiff;
