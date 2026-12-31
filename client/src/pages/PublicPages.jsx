const h2 = 'text-2xl font-semibold tracking-tight'
const muted = 'text-slate-600 leading-7'

export function Head({ title, text }) {
  return (
    <header className="max-w-2xl py-14">
      <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
      <p className={`mt-4 text-lg ${muted}`}>{text}</p>
    </header>
  )
}

export function Rows({ items }) {
  return (
    <dl className="divide-y divide-slate-200 border-y border-slate-200">
      {items.map(([term, text]) => (
        <div key={term} className="grid gap-2 py-6 md:grid-cols-[16rem_1fr]">
          <dt className="font-semibold">{term}</dt>
          <dd className={muted}>{text}</dd>
        </div>
      ))}
    </dl>
  )
}

export function Code({ children }) {
  return <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 text-sm leading-6 text-slate-100">{children}</pre>
}

export function Product() {
  return (
    <>
      <Head title="From a changed response to a clear decision" text="DriftWatch records the shape of each JSON response, compares new responses with the version you approved, and shows exactly which field is different." />
      <h2 className={`${h2} mb-4`}>Review changes</h2>
      <Rows items={[
        ['Severity you can act on', 'A removed field or changed type is breaking. A field becoming null is a warning. A new field is non-breaking.'],
        ['Accept or reject', 'Accepting makes the new shape the approved version. Rejecting keeps the old one.'],
        ['Version history', 'Look back at earlier approved versions of an endpoint.'],
        ['Release approval', 'Declare planned changes before you ship. Alerts that match the declaration exactly are accepted for you.'],
      ]} />
      <h2 className={`${h2} mb-4 mt-14`}>Run your API with less guesswork</h2>
      <Rows items={[
        ['Endpoint usage', 'See call counts and when each route was last used.'],
        ['Unused endpoints', 'A recorded route is marked unused after 30 days without a call, by default.'],
        ['Separate environments', 'Development, staging and production each have their own key and data.'],
        ['Background delivery', 'The middleware sends events in the background and retries, so your API does not wait.'],
      ]} />
    </>
  )
}

export function Security() {
  return (
    <>
      <Head title="Your response values stay in your app" text="The middleware reads each response inside your server and sends a description of its structure." />
      <div className="mb-14 grid gap-4 md:grid-cols-2">
        <div><p className="mb-2 font-semibold">Your API returns</p><Code>{'{ "email": "asha@example.com",\n  "balance": 4200 }'}</Code></div>
        <div><p className="mb-2 font-semibold">DriftWatch learns</p><Code>{'{ "email": "string",\n  "balance": "number" }'}</Code></div>
      </div>
      <Rows items={[
        ['What is sent', 'Route names, field names and types, status codes, timing and your release name.'],
        ['Passwords', 'Stored as bcrypt hashes. Reset links work once and expire after 30 minutes.'],
        ['API keys', 'Stored as SHA-256 hashes. A separate release key is needed to declare changes.'],
        ['Access', 'Projects and their data are private to the account that owns them.'],
        ['Abuse limits', 'Sign-ups, failed logins, invalid keys and event traffic are rate limited.'],
        ['Known limits', 'Data used as a field name can still be sent. Field names that look like emails or IDs are replaced with *. Resetting a password does not end sessions that are already open; they expire within one day.'],
      ]} />
    </>
  )
}

const sections = [
  ['start', 'Quick start', 'Create an account, add a project and copy the key for your environment. Then install the Express 5 middleware.',
    'npm install @nonchalant/driftwatch-express'],
  ['middleware', 'Add the middleware', 'Place it before your routes. Keep the key in an environment variable.',
    `const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

app.use(driftwatchMiddleware({
  endpoint: "https://driftwatch-gcjr.onrender.com/api/ingest/events",
  apiKey: process.env.DRIFTWATCH_API_KEY,
  onError: (error) => console.warn(error.message),
}));`],
  ['powershell', 'Run it on Windows', 'In PowerShell, set the key in the same terminal that starts your app.',
    '$env:DRIFTWATCH_API_KEY="your-key"\nnode app.js'],
  ['options', 'Options', 'endpoint and apiKey are needed. release names the running release. normalizePath cleans IDs from route names. onError is called when an event is given up.'],
  ['releases', 'Declare a release', 'Send a POST to /api/releases with your release key in the x-api-key header. Set the same release name in the middleware.',
    `{
  "release": "v2",
  "environment": "production",
  "changes": [{
    "endpoint": "GET /users/:id",
    "path": "$.id",
    "from": "number",
    "to": "string"
  }]
}`],
  ['help', 'Troubleshooting', 'A 401 reply means the key is wrong or missing. No alert on the first call is normal: it becomes the approved version. Only successful res.json responses are checked. Events still waiting are lost if your app restarts.'],
]

export function Docs() {
  return (
    <>
      <Head title="Documentation" text="Connect an Express app and read your first alert." />
      <div className="gap-12 md:grid md:grid-cols-[13rem_1fr]">
        <nav aria-label="On this page" className="mb-8 flex flex-col items-start gap-3 text-sm md:sticky md:top-6 md:self-start">
          {sections.map(([id, title]) => <a key={id} href={`#${id}`} className="text-slate-600 hover:text-indigo-700">{title}</a>)}
        </nav>
        <div className="min-w-0 space-y-12">
          {sections.map(([id, title, text, code]) => (
            <section key={id} id={id} className="scroll-mt-6 space-y-4">
              <h2 className={h2}>{title}</h2>
              <p className={muted}>{text}</p>
              {code && <Code>{code}</Code>}
            </section>
          ))}
        </div>
      </div>
    </>
  )
}

export function Changelog() {
  return (
    <>
      <Head title="Changelog" text="What changed in December 2026." />
      <Rows items={[
        ['Accounts', 'Password reset by email.'],
        ['Packages', 'The schema engine and Express middleware are available on npm.'],
        ['Reliability', 'Event queue, retries, a health check and safer error messages.'],
        ['Website', 'New home page and login screen.'],
      ]} />
    </>
  )
}
