import { useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import Projects from "../Projects.jsx";
import ThemeToggle from "../ThemeToggle.jsx";
import { control } from "../ui.js";

const links = [
  ["/", "Overview"],
  ["/changes", "Schema changes"],
  ["/endpoints", "Endpoints"],
  ["/setup", "Setup and API keys"],
  ["/profile", "Profile"],
  ["/help", "Help"],
];

// Planned features are shown so people know they are coming, but cannot be opened yet
const comingSoon = ["Alerts", "Usage analytics", "Settings"];

function DashboardLayout({ projectId, environment, onProject, onEnvironment, error, onLogout }) {
  const [projects, setProjects] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 md:flex" style={{ fontFamily: '"Average Sans", sans-serif' }}>
      {menuOpen && (
        <button type="button" aria-label="Close menu" onClick={closeMenu} className="fixed inset-0 z-30 bg-black/50 md:hidden" />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col justify-between bg-slate-600 p-4 text-slate-300 transition-transform duration-200 md:sticky md:top-0 md:h-screen md:w-60 md:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div>
          <p className="mb-6 px-2 text-2xl text-white" style={{ fontFamily: '"Rammetto One", sans-serif' }}>
            DriftWatch
          </p>
          <nav aria-label="Main" className="flex flex-col gap-1">
            {links.map(([to, label]) => (
              <NavLink
                key={to}
                to={to}
                end
                onClick={closeMenu}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm ${isActive ? "bg-indigo-600 text-white" : "hover:bg-slate-800"}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <p className="mt-6 px-3 text-xs uppercase tracking-wide text-slate-500">Coming soon</p>
          <ul className="mt-2 flex flex-col gap-1 px-3 text-sm text-slate-500">
            {comingSoon.map((label) => (
              <li key={label} className="flex items-center justify-between">
                <span>{label}</span>
                <span className="rounded-full bg-slate-200 px-2 text-xs text-slate-600">Soon</span>
              </li>
            ))}
          </ul>
        </div>
        <button type="button" onClick={onLogout} className="rounded-lg border border-slate-400 px-3 py-2 text-sm hover:bg-slate-800">
          Log out
        </button>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex flex-wrap items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 md:px-6">
          <button
            type="button"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm md:hidden"
          >
            Menu
          </button>
          <select aria-label="Project" className={control} value={projectId} onChange={(e) => onProject(e.target.value)}>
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
          <div className="ml-auto flex items-center gap-3">
            <ThemeToggle />
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${error ? "bg-red-100 text-red-800" : "bg-green-100 text-green-800"}`}>
              ● {error ? "Offline" : "Live"}
            </span>
          </div>
        </header>

        <main className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-6">
          {error && <p className="rounded-lg bg-red-100 p-3 text-sm text-red-800">{error}. Retrying automatically.</p>}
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
