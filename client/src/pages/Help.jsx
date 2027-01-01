import { Link } from 'react-router-dom'
import { card } from '../ui.js'

const faqs = [
  ['Why is there no alert on the first response?', 'The first successful response for each route becomes the approved version (version 1). Alerts start when a later response differs from it.'],
  ['Which responses does DriftWatch observe?', 'Only successful JSON responses sent with res.json() and a 2xx status. Other responses are not checked.'],
  ['Why does a route not appear?', 'A route appears after it has been called at least once. Routes that are never called are not discovered.'],
  ['How do I rotate a key?', 'Open Setup and API keys and click New key. The old key stops working immediately, so update your app right away.'],
  ['What data leaves my API?', 'Route names, field names and types, status codes, timing and your release name. Field names that look like emails or IDs are replaced with *, but values are never sent.'],
  ['What happens if DriftWatch is unavailable?', 'Your API keeps responding, because events are sent in the background. Events waiting in memory can be lost if your app restarts.'],
  ['How do release approvals work?', 'A change is accepted automatically only if your release lists it exactly: same route, path, kind and types. Anything else raises a normal alert.'],
  ['Why is a type change not detected?', 'Each type is compared with the approved version. If that type was already approved, switching back to it shows no alert.'],
]

function Help({ projectId, environment, events, loaded }) {
  const steps = [
    ['Create a project', Boolean(projectId), '/setup'],
    ['Copy its production or development key into your app', Boolean(projectId), '/setup'],
    ['Make one request to your API', loaded && events.length > 0, '/endpoints'],
    ['Change a response and review the alert', events.some((e) => e.status !== 'open'), '/changes'],
  ]

  return (
    <>
      <h1 className="text-2xl font-bold">Help</h1>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Getting started</h2>
        <ol className="space-y-2 text-sm">
          {steps.map(([label, done, to]) => (
            <li key={label} className="flex items-center gap-3">
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${done ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-600'}`}>
                {done ? '✓' : ''}
              </span>
              <Link to={to} className={done ? 'text-slate-500 line-through' : 'text-indigo-600 hover:underline'}>{label}</Link>
            </li>
          ))}
        </ol>
        {!projectId && <p className="mt-3 text-sm text-slate-500">Environment selected: {environment}</p>}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Frequently asked questions</h2>
        <dl className="space-y-4 text-sm">
          {faqs.map(([question, answer]) => (
            <div key={question}>
              <dt className="font-semibold">{question}</dt>
              <dd className="mt-1 text-slate-600">{answer}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  )
}

export default Help
