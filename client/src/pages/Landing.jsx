const features = [
  ['Catch breaking changes', 'See when a field changes type, disappears or becomes null.'],
  ['You stay in control', 'Accept or reject a change, and keep a history of approved versions.'],
  ['Plan your releases', 'Declare intended changes so they are accepted without clicking.'],
  ['Find unused routes', 'See which called endpoints have gone quiet.'],
]

function Landing({ onLogin, onRegister }) {
  return (
    <div className="min-h-screen bg-slate-900 text-white" style={{ fontFamily: '"Instrument Sans", sans-serif' }}>
      <header className="mx-auto flex max-w-5xl items-center justify-between p-6">
        <span className="text-2xl" style={{ fontFamily: 'Alatsi, sans-serif' }}>DriftWatch</span>
        <button type="button" onClick={onLogin} className="rounded-lg border border-slate-600 px-4 py-2 text-sm hover:bg-slate-800">Log in</button>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-16">
        <section className="py-12 text-center">
          <h1 className="text-4xl font-bold sm:text-5xl">Know when your API changes before your frontend breaks.</h1>
          <p className="mx-auto mt-4 max-w-2xl text-slate-300">
            Add a small middleware to your Express app. DriftWatch checks the structure of your responses, not their values.
          </p>
          <button type="button" onClick={onRegister} className="mt-8 rounded-lg bg-indigo-600 px-6 py-3 font-semibold hover:bg-indigo-500">
            Create a free account
          </button>
        </section>

        <div className="mx-auto max-w-md rounded-xl bg-slate-800 p-5 font-mono text-sm">
          <p className="text-slate-400">GET /api/products</p>
          <p className="mt-2 text-red-300">- "price": 499</p>
          <p className="text-green-300">+ "price": "499"</p>
          <p className="mt-3 text-amber-300">Breaking: number → string</p>
        </div>

        <section className="mt-12 grid gap-4 sm:grid-cols-2">
          {features.map(([title, text]) => (
            <article key={title} className="rounded-xl border border-slate-700 p-5">
              <h2 className="font-semibold">{title}</h2>
              <p className="mt-1 text-sm text-slate-400">{text}</p>
            </article>
          ))}
        </section>
      </main>
    </div>
  )
}

export default Landing
