import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { apiFetch } from '../api.js'
import { card } from '../ui.js'

// One line per part of the schema, e.g. "$[].price: number"
function lines(node, path = '$') {
  if (!node?.type) return []
  const own = `${path}: ${node.type}${node.optional ? ' (optional)' : ''}`
  const fields = Object.entries(node.properties || {}).flatMap(([key, child]) => lines(child, `${path}.${key}`))
  return [own, ...fields, ...lines(node.items, `${path}[]`)]
}

function EndpointDetail({ projectId, environment }) {
  const [params] = useSearchParams()
  const method = params.get('method') || ''
  const path = params.get('path') || ''
  const [state, setState] = useState({ key: '', versions: null, alerts: null, usage: null, failed: false })
  const key = `${projectId}:${environment}:${method}:${path}`
  const current = state.key === key ? state : { versions: null, alerts: null, usage: null, failed: false }

  useEffect(() => {
    if (!projectId || !method || !path) return
    const query = new URLSearchParams({ projectId, environment, method, path })
    Promise.all([
      apiFetch(`/api/versions?${query}`).then((r) => (r.ok ? r.json() : Promise.reject())),
      apiFetch(`/api/drift-events?projectId=${projectId}&environment=${environment}`).then((r) => (r.ok ? r.json() : Promise.reject())),
      apiFetch(`/api/endpoints?projectId=${projectId}&environment=${environment}`).then((r) => (r.ok ? r.json() : Promise.reject())),
    ])
      .then(([versions, alerts, usage]) =>
        setState({
          key,
          versions,
          alerts: alerts.filter((a) => a.method === method && a.path === path),
          usage: usage.find((u) => u.method === method && u.path === path) || null,
          failed: false,
        }),
      )
      .catch(() => setState({ key, versions: null, alerts: null, usage: null, failed: true }))
  }, [projectId, environment, method, path, key])

  if (!method || !path) {
    return <p>Choose an endpoint from the <Link className="text-indigo-600 underline" to="/endpoints">Endpoints</Link> page.</p>
  }

  const approved = current.versions?.[0]
  const openAlerts = (current.alerts || []).filter((a) => a.status === 'open')

  return (
    <>
      <Link to="/endpoints" className="text-sm text-indigo-600">← All endpoints</Link>
      <div>
        <h1 className="font-mono text-2xl font-semibold">{method} {path}</h1>
        <p className="text-sm text-slate-500">Environment: {environment}</p>
      </div>

      {current.failed && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">Could not load this endpoint. Try again in a moment.</p>}

      <section className="grid gap-4 sm:grid-cols-3">
        <article className={card}>
          <h2 className="text-sm text-slate-600">Calls</h2>
          <p className="text-3xl tabular-nums">{current.usage?.hits ?? '–'}</p>
        </article>
        <article className={card}>
          <h2 className="text-sm text-slate-600">Last called</h2>
          <p className="text-sm">{current.usage ? new Date(current.usage.lastSeen).toLocaleString() : '–'}</p>
        </article>
        <article className={card}>
          <h2 className="text-sm text-slate-600">Open alerts</h2>
          <p className="text-3xl tabular-nums text-red-600">{openAlerts.length}</p>
        </article>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Approved schema</h2>
        {approved ? (
          <>
            <p className="mb-2 text-sm text-slate-600">Version {approved.version}, {approved.release ? `release ${approved.release}` : approved.source}</p>
            <pre className="overflow-x-auto rounded-lg bg-slate-100 p-3 text-sm">{lines(approved.schema).join('\n')}</pre>
          </>
        ) : (
          <p className="text-sm text-slate-500">{current.versions ? 'No response has been recorded for this endpoint yet.' : 'Loading…'}</p>
        )}
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Version history</h2>
        <ol className="space-y-3 text-sm">
          {(current.versions || []).map((v) => (
            <li key={v.version} className="border-l-2 border-slate-200 pl-3">
              <p className="font-semibold">Version {v.version} · {v.release ? `release ${v.release}` : v.source}</p>
              <p className="text-slate-500">{new Date(v.createdAt).toLocaleString()}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Alerts for this endpoint</h2>
        {(current.alerts || []).length === 0 && current.alerts && <p className="text-sm text-slate-500">No alerts.</p>}
        <ul className="space-y-2 text-sm">
          {(current.alerts || []).map((a) => (
            <li key={a._id}>
              <span className="font-semibold">{a.status}</span> · seen {a.count} {a.count === 1 ? 'time' : 'times'}
              {a.changes.map((c, i) => <div key={i} className="text-slate-600">{c.path}: {c.kind.replace(/_/g, ' ')}{c.before ? ` (${c.before} → ${c.after})` : ''}</div>)}
            </li>
          ))}
        </ul>
        <Link to="/changes" className="mt-3 inline-block text-sm text-indigo-600">Review changes →</Link>
      </section>
    </>
  )
}

export default EndpointDetail
