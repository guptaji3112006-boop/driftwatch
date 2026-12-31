import { useEffect } from 'react'
import { BrowserRouter, Link, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import { Changelog, Docs, Product, Security } from './PublicPages.jsx'

const pages = [['/', 'Home'], ['/product', 'Product'], ['/security', 'Security'], ['/docs', 'Docs'], ['/changelog', 'Changelog']]

const steps = [
  ['01 Connect', 'Add one middleware to your Express app.'],
  ['02 Watch', 'DriftWatch learns the shape of each response.'],
  ['03 Decide', 'Accept or reject every change.'],
]

function Home({ onRegister }) {
  return (
    <>
      <section className="py-20 text-center">
        <h1 className="text-5xl font-bold sm:text-7xl" style={{ fontFamily: 'Alatsi, sans-serif' }}>DriftWatch.</h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-slate-300">Know when your API changes before your frontend breaks.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={onRegister} className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold">Get started, it’s free</button>
          <Link to="/docs" className="rounded-lg border border-slate-700 px-6 py-3">Read the docs</Link>
        </div>
      </section>

      <div className="rounded-xl border border-slate-800 bg-black p-5 font-mono text-sm">
        <p className="text-slate-400">GET /api/products</p>
        <p className="mt-2 text-red-300">- "price": 499</p>
        <p className="text-green-300">+ "price": "499"</p>
        <p className="mt-3 text-amber-300">Breaking: number → string</p>
      </div>

      <section className="py-16">
        <h2 className="text-2xl font-bold">How it works</h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {steps.map(([title, text]) => (
            <article key={title} className="rounded-xl border border-slate-800 p-5">
              <h3 className="font-semibold text-indigo-300">{title}</h3>
              <p className="mt-2 text-sm text-slate-400">{text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => window.scrollTo(0, 0), [pathname])
  return null
}

function Landing({ onLogin, onRegister }) {
  return (
    <BrowserRouter>
      <ScrollTop />
      <div className="flex min-h-screen flex-col bg-neutral-950 text-white" style={{ fontFamily: '"Instrument Sans", sans-serif' }}>
        <header className="mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-4 p-6">
          <Link to="/" className="text-2xl" style={{ fontFamily: 'Alatsi, sans-serif' }}>DriftWatch</Link>
          <nav className="order-last flex w-full gap-5 overflow-x-auto text-sm md:order-none md:w-auto">
            {pages.map(([to, label]) => (
              <NavLink key={to} to={to} end className={({ isActive }) => (isActive ? 'text-white' : 'text-slate-400 hover:text-white')}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex gap-3 text-sm">
            <button type="button" onClick={onLogin} className="px-2 py-2">Sign in</button>
            <button type="button" onClick={onRegister} className="rounded-lg bg-white px-4 py-2 font-semibold text-black">Get started</button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-6">
          <Routes>
            <Route path="/product" element={<Product />} />
            <Route path="/security" element={<Security />} />
            <Route path="/docs" element={<Docs />} />
            <Route path="/changelog" element={<Changelog />} />
            <Route path="*" element={<Home onRegister={onRegister} />} />
          </Routes>
        </main>

        <footer className="border-t border-slate-800 p-6 text-center text-sm text-slate-500">
          <a href="https://github.com/guptaji3112006-boop/driftwatch">GitHub</a> · © 2026 DriftWatch
        </footer>
      </div>
    </BrowserRouter>
  )
}

export default Landing
