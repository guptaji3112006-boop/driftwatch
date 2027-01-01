import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Projects from "../Projects.jsx";
import { control } from "../ui.js";

const links = [
  ["/", "Overview"],
  ["/changes", "Schema changes"],
  ["/endpoints", "Endpoints"],
  ["/setup", "Setup and API keys"],
  ["/help", "Help"],
];

function DashboardLayout({
  projectId,
  environment,
  onProject,
  onEnvironment,
  error,
  onLogout,
}) {
  const [projects, setProjects] = useState([]);
  const { pathname } = useLocation();

  return (
    <div
      className="min-h-screen bg-slate-100 text-slate-900 md:flex"
      style={{ fontFamily: '"Instrument Sans", sans-serif' }}
    >
      <aside className="bg-slate-600 p-4 text-slate-300 md:w-60 md:shrink-0">
        <p
          className="mb-4 text-2xl text-white"
          style={{ fontFamily: "Alatsi, sans-serif" }}
        >
          DriftWatch
        </p>
        <nav className="flex gap-1 overflow-x-auto md:flex-col">
          {links.map(([to, label]) => (
            <NavLink
              key={to}
              to={to}
              end
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-3 py-2 text-sm ${isActive ? "bg-indigo-600 text-white" : "hover:bg-slate-800"}`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
        <button
          type="button"
          onClick={onLogout}
          className="mt-4 rounded-lg border border-slate-400 px-3 py-2 text-sm hover:bg-slate-800 md:w-full"
        >
          Log out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-6 py-3">
          <select
            aria-label="Project"
            className={control}
            value={projectId}
            onChange={(e) => onProject(e.target.value)}
          >
            {projects.length === 0 && <option value="">No project yet</option>}
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Current environment"
            className={control}
            value={environment}
            onChange={(e) => onEnvironment(e.target.value)}
          >
            <option value="development">Development</option>
            <option value="staging">Staging</option>
            <option value="production">Production</option>
          </select>
          <span
            className={`ml-auto rounded-full px-3 py-1 text-xs font-semibold ${error ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}
          >
            ● {error ? "Offline" : "Live"}
          </span>
        </header>

        <main className="mx-auto flex max-w-5xl flex-col gap-6 p-6">
          {error && (
            <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800">
              {error}. Retrying automatically.
            </p>
          )}
          {!projectId && pathname !== "/setup" && (
            <p>
              Create a project first in{" "}
              <Link className="text-indigo-600 underline" to="/setup">
                Setup
              </Link>
              .
            </p>
          )}
          <div hidden={pathname !== "/setup"}>
            <Projects
              selected={projectId}
              onSelect={onProject}
              environment={environment}
              onEnvironment={onEnvironment}
              onList={setProjects}
            />
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
