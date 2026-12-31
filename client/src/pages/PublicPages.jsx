const box = 'rounded-xl border border-slate-800 p-5'
const code = 'overflow-x-auto rounded-lg bg-black p-4 text-sm text-green-300'

function Page({ title, intro, children }) {
  return (
    <section className="space-y-6 py-12">
      <h1 className="text-4xl font-bold">{title}</h1>
      <p className="text-slate-400">{intro}</p>
      {children}
    </section>
  )
}

function List({ items }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {items.map(([title, text]) => (
        <article key={title} className={box}>
          <h2 className="font-semibold">{title}</h2>
          <p className="mt-1 text-sm text-slate-400">{text}</p>
        </article>
      ))}
    </div>
  )
}

export function Product() {
  return (
    <Page title="Product" intro="Watch your API responses and know when their shape changes.">
      <List items={[
        ['Schema drift alerts', 'Type changes, removed fields, new fields and nulls.'],
        ['Accept or reject', 'You decide what becomes the approved version.'],
        ['Release approval', 'Declare planned changes before a release.'],
        ['Unused endpoints', 'Find routes that have stopped being called.'],
        ['Three environments', 'Separate keys for development, staging and production.'],
        ['Version history', 'See earlier approved versions of an endpoint.'],
      ]} />
    </Page>
  )
}

const setup = `const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

// Add this before your routes
app.use(driftwatchMiddleware({
  endpoint: "https://driftwatch-gcjr.onrender.com/api/ingest/events",
  apiKey: process.env.DRIFTWATCH_API_KEY,
}));`

export function Docs() {
  return (
    <Page title="Docs" intro="Set up DriftWatch in an Express 5 app.">
      <h2 className="font-semibold">1. Create an account and a project, then copy an API key</h2>
      <h2 className="font-semibold">2. Install</h2>
      <pre className={code}>npm install @nonchalant/driftwatch-express</pre>
      <h2 className="font-semibold">3. Add the middleware</h2>
      <pre className={code}>{setup}</pre>
      <h2 className="font-semibold">4. Call your API and open Schema changes</h2>
      <p className="text-sm text-slate-400">The first response is saved as approved. Only successful res.json responses are checked.</p>
    </Page>
  )
}

export function Security() {
  return (
    <Page title="Security" intro="What DriftWatch receives and how your account is protected.">
      <List items={[
        ['No response values', 'Route names, field names, types, status codes and timing are sent.'],
        ['Hashed secrets', 'Passwords and API keys are stored as hashes.'],
        ['Private projects', 'Your project data is visible only to your account.'],
        ['Rate limits', 'Repeated failed login attempts are limited.'],
      ]} />
      <p className="text-sm text-amber-300">Know this: data used as a field name can still be sent. Field names that look like emails or IDs are hidden.</p>
    </Page>
  )
}

const changes = [
  'Password reset by email',
  'npm packages ready to install',
  'Event queue and retries in the SDK',
  'Safer error messages and a health check',
  'New landing page and login screen',
]

export function Changelog() {
  return (
    <Page title="Changelog" intro="December 2026">
      <ul className="space-y-3">
        {changes.map((text) => (
          <li key={text} className={box}>{text}</li>
        ))}
      </ul>
    </Page>
  )
}
