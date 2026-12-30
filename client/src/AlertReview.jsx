import { useState } from 'react'
import { apiFetch } from './api.js'

const button = 'rounded-lg border border-slate-300 px-3 py-1 text-sm hover:bg-slate-50 disabled:opacity-50'

// Turns a schema into lines such as "$[].price: number"
function lines(node, path = '$') {
  if (!node?.type) return []
  const own = `${path}: ${node.type}${node.optional ? ' (optional)' : ''}`
  const fields = Object.entries(node.properties || {}).flatMap(([key, child]) => lines(child, `${path}.${key}`))
  return [own, ...fields, ...lines(node.items, `${path}[]`)]
}

function AlertReview({ alert, projectId, environment }) {
  const [versions, setVersions] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function review(action) {
    setBusy(true)
    setMessage('')
    try {
      const res = await apiFetch(`/api/drift-events/${alert._id}/${action}?projectId=${projectId}`, { method: 'POST' })
      if (!res.ok) setMessage((await res.json()).message)
      else setVersions(null)
    } catch {
      setMessage('Cannot reach the server')
    }
    setBusy(false)
  }

  async function toggleHistory() {
    if (versions) return setVersions(null)
    const query = new URLSearchParams({ projectId, environment, method: alert.method, path: alert.path })
    try {
      const res = await apiFetch(`/api/versions?${query}`)
      if (!res.ok) throw new Error()
      setVersions(await res.json())
    } catch {
      setMessage('Could not load the history')
    }
  }

  return (
    <div className="mt-3 border-t border-slate-200 pt-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="mr-auto text-slate-600">
          Status: <b>{alert.status}</b>
          {alert.release && ` by release ${alert.release}`} · seen {alert.count} {alert.count === 1 ? 'time' : 'times'}
        </span>
        {alert.status === 'open' && (
          <>
            <button type="button" className={button} disabled={busy} onClick={() => review('accept')}>
              Accept as new version
            </button>
            <button type="button" className={button} disabled={busy} onClick={() => review('reject')}>
              Reject
            </button>
          </>
        )}
        <button type="button" className={button} onClick={toggleHistory}>
          {versions ? 'Hide history' : 'Version history'}
        </button>
      </div>
      {message && <p className="mt-2 text-sm text-red-600">{message}</p>}
      {versions?.map((v) => (
        <details key={v.version} className="mt-2 text-sm">
          <summary className="cursor-pointer">
            Version {v.version} · {v.release ? `release ${v.release}` : v.source} · {new Date(v.createdAt).toLocaleString()}
          </summary>
          <pre className="mt-1 overflow-x-auto rounded-lg bg-slate-100 p-3">{lines(v.schema).join('\n')}</pre>
        </details>
      ))}
    </div>
  )
}

export default AlertReview
