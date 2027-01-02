import DocsPage from "./DocsPage.jsx";
import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Link,
  NavLink,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import {
  Changelog,
  Code,
  Product,
  Rows,
  Security,
} from "./PublicPages.jsx";
import { Privacy, Terms } from "./Legal.jsx";

const pages = [
  ["/", "Home"],
  ["/product", "Product"],
  ["/security", "Security"],
  ["/docs", "Docs"],
  ["/changelog", "Changelog"],
];
const primary =
  "rounded-lg bg-indigo-700 px-5 py-3 font-semibold text-white hover:bg-indigo-800";

const examples = {
  "Type changed": [
    '"price": 499',
    '"price": "499"',
    "Breaking",
    "bg-red-100 text-red-800",
  ],
  "Field removed": [
    '"name": "Pen"',
    "(missing)",
    "Breaking",
    "bg-red-100 text-red-800",
  ],
  "Became null": [
    '"price": 499',
    '"price": null',
    "Warning",
    "bg-amber-100 text-amber-900",
  ],
  "Field added": [
    "(missing)",
    '"color": "blue"',
    "Non-breaking",
    "bg-green-100 text-green-800",
  ],
};

function Demo() {
  const [name, setName] = useState("Type changed");
  const [before, after, severity, tone] = examples[name];
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-lg">
      <div className="flex flex-wrap gap-2">
        {Object.keys(examples).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === name}
            onClick={() => setName(key)}
            className={`rounded-full px-3 py-1 text-sm ${key === name ? "bg-slate-900 text-white" : "bg-slate-100"}`}
          >
            {key}
          </button>
        ))}
      </div>
      <p className="my-4 flex items-center justify-between font-mono text-sm">
        GET /products{" "}
        <span
          className={`rounded-full px-3 py-1 font-sans font-semibold ${tone}`}
        >
          {severity}
        </span>
      </p>
      <Code>
        <span className="block text-slate-400">approved {before}</span>
        <span className="block">new {after}</span>
      </Code>
    </div>
  );
}

function Home({ onRegister }) {
  return (
    <>
      <section className="grid items-center gap-10 py-16 lg:grid-cols-2">
        <div>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Catch API changes before your frontend breaks
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-600">
            DriftWatch watches the structure of your Express responses and tells
            you when a field changes, disappears or turns null.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            <button type="button" onClick={onRegister} className={primary}>
              Create free account
            </button>
            <Link to="/docs" className="font-semibold text-indigo-700">
              Read the docs
            </Link>
          </div>
        </div>
        <Demo />
      </section>

      <h2 className="mb-4 mt-8 text-2xl font-semibold">How it works</h2>
      <Rows
        items={[
          [
            "1. Connect your app",
            "Install one npm package and add the middleware before your routes.",
          ],
          [
            "2. Approve a starting shape",
            "The first successful response of each endpoint becomes its approved version.",
          ],
          [
            "3. Review what changes",
            "Later differences appear as alerts. You accept or reject each one.",
          ],
        ]}
      />

      <section className="mt-16 rounded-2xl bg-slate-900 p-10 text-white">
        <h2 className="text-2xl font-semibold">
          Set it up on one of your routes
        </h2>
        <p className="mb-6 mt-2 text-slate-300">
          Start with development and move to production when you are ready.
        </p>
        <button type="button" onClick={onRegister} className={primary}>
          Create free account
        </button>
      </section>
    </>
  );
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function Landing({ onLogin, onRegister }) {
  return (
    <BrowserRouter>
      <ScrollTop />
      <div
        className="flex min-h-screen flex-col bg-slate-50 text-slate-900"
        style={{ fontFamily: '"Average Sans", sans-serif' }}
      >
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-6 py-4">
            <Link
              to="/"
              className="text-2xl"
              style={{ fontFamily: "Rammetto One, sans-serif" }}
            >
              DriftWatch
            </Link>
            <nav className="order-last flex w-full gap-6 overflow-x-auto text-sm md:order-none md:w-auto">
              {pages.map(([to, label]) => (
                <NavLink
                  key={to}
                  to={to}
                  end
                  className={({ isActive }) =>
                    isActive
                      ? "font-semibold text-indigo-700"
                      : "text-slate-600"
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
            <div className="flex items-center gap-4 text-sm font-semibold">
              <button type="button" onClick={onLogin}>
                Log in
              </button>
              <button
                type="button"
                onClick={onRegister}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-white"
              >
                Sign up
              </button>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-6 pb-20">
          <Routes>
            <Route path="/product" element={<Product />} />
            <Route path="/security" element={<Security />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/docs/:slug" element={<DocsPage />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />
            <Route path="*" element={<Home onRegister={onRegister} />} />
          </Routes>
        </main>
        <footer className="border-t border-slate-200 bg-white py-8 text-center text-sm text-slate-500">
          DriftWatch, 2026. <a className="underline" href="/privacy">Privacy</a>{" "}<a className="underline" href="/terms">Terms</a>{" "}
          {/* <a
            className="underline"
            href="https://github.com/guptaji3112006-boop/driftwatch"
          >
            Source on GitHub
          </a> */}
        </footer>
      </div>
    </BrowserRouter>
  );
}

export default Landing;
