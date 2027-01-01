import { Link } from 'react-router-dom'
import AlertCard from '../AlertCard.jsx'
import { card } from '../ui.js'

function Overview({ events, loaded, projectId, environment }) {
  const loading = projectId && !loaded
  const open = events.filter((e) => e.status === 'open')
  const stats = [
    ['Open alerts', open.length, 'text-slate-900'],
    ['Open breaking changes', open.flatMap((e) => e.changes).filter((c) => c.severity === 'breaking').length, 'text-red-600'],
    ['Endpoints with alerts', new Set(open.map((e) => `${e.method} ${e.path}`)).size, 'text-indigo-600'],
  ]

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Overview</h1>
        <p className="text-sm text-slate-500">Based on the latest 50 alerts</p>
      </div>
      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value, color]) => (
          <article key={label} className={card}>
            <h2 className="text-sm text-slate-600">{label}</h2>
            <p className={`text-3xl tabular-nums ${color}`}>{loaded ? value : '–'}</p>
          </article>
        ))}
      </section>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Recent changes</h2>
        <Link to="/changes" className="text-sm text-indigo-600">View all</Link>
      </div>
      {events.slice(0, 3).map((event) => (
        <AlertCard key={event._id} event={event} projectId={projectId} environment={environment} />
      ))}
      {loading && <p role="status" className="text-sm text-slate-500">Loading alerts…</p>}
      {loaded && events.length === 0 && <div className={card}>No drift detected yet.</div>}
    </>
  )
}

export default Overview
