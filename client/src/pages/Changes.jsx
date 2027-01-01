import { useState } from 'react'
import AlertCard from '../AlertCard.jsx'
import { card, control } from '../ui.js'

function Changes({ events, loaded, projectId, environment }) {
  const [search, setSearch] = useState('')
  const [severity, setSeverity] = useState('all')
  const [status, setStatus] = useState('all')

  const shown = events.filter(
    (e) =>
      `${e.method} ${e.path}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (severity === 'all' || e.changes.some((c) => c.severity === severity)) &&
      (status === 'all' || e.status === status),
  )

  return (
    <>
      <h1 className="text-2xl font-bold">Schema changes</h1>
      <div className="flex flex-wrap gap-3">
        <input type="search" aria-label="Search endpoint" placeholder="Search endpoint..." className={`${control} flex-1`} value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Severity" className={control} value={severity} onChange={(e) => setSeverity(e.target.value)}>
          <option value="all">All severities</option>
          <option value="breaking">Breaking</option>
          <option value="warning">Warning</option>
          <option value="non-breaking">Non-breaking</option>
        </select>
        <select aria-label="Status" className={control} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All statuses</option>
          <option value="open">Open</option>
          <option value="accepted">Accepted</option>
          <option value="rejected">Rejected</option>
          <option value="superseded">Superseded</option>
        </select>
      </div>
      {shown.map((event) => (
        <AlertCard key={event._id} event={event} projectId={projectId} environment={environment} />
      ))}
      {projectId && !loaded && <p role="status" className="text-sm text-slate-500">Loading alerts…</p>}
      {loaded && shown.length === 0 && (
        <div className={card}>{events.length === 0 ? 'No drift detected yet.' : 'No changes match your filters.'}</div>
      )}
    </>
  )
}

export default Changes
