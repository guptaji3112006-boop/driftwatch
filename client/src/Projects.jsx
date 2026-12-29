import { useEffect, useState } from "react";
import { apiFetch } from "./api.js";

function Projects({ selected, onSelect }) {
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/projects")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then((list) => {
        setProjects(list);
        if (list.length) onSelect(list[0]._id);
      })
      .catch(() => setError("Could not load projects"));
  }, [onSelect]);

  async function create(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await apiFetch("/api/projects", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message);
      setProjects((list) => [...list, data]);
      setApiKey(data.apiKey);
      onSelect(data._id);
      setName("");
    } catch {
      setError("Cannot reach the server");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 font-semibold">Projects</h2>
      <form onSubmit={create} className="flex gap-2">
        <input
          className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
          placeholder="Project name"
          required
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button
          disabled={saving}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {saving ? "Creating..." : "Create"}
        </button>
      </form>
      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      {apiKey && (
        <div className="mt-3 rounded-lg bg-amber-100 p-3 text-sm text-amber-900">
          <p>Copy this key now. It will not be shown again.</p>
          <code className="break-all">{apiKey}</code>
        </div>
      )}
      {projects.length > 0 && (
        <label className="mt-3 flex items-center gap-2 text-sm">
          Showing project
          <select
            className="rounded-lg border border-slate-300 px-3 py-2"
            value={selected}
            onChange={(e) => onSelect(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </section>
  );
}

export default Projects;