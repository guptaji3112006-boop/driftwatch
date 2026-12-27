import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [events, setEvents] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const load = () =>
      fetch('/api/drift-events')
        .then((res) => {
          if (!res.ok) throw new Error('Could not load events')
          return res.json()
        })
        .then((data) => {
          setEvents(data)
          setError('')
        })
        .catch((err) => setError(err.message))

    load()
    const timer = setInterval(load, 3000)
    return () => clearInterval(timer)
  }, [])

  return (
    <main>
      <h1>DriftWatch</h1>
      {error && <p>{error}</p>}
      {!error && events.length === 0 && <p>No drift detected yet.</p>}
      {events.map((event) => (
        <section key={event._id}>
          <h3>{event.method} {event.path}</h3>
          <p>{new Date(event.createdAt).toLocaleString()}</p>
          <ul>
            {event.changes.map((c, i) => (
              <li key={i}>
                {c.severity}: {c.path} {c.kind} ({c.before || '-'} → {c.after || '-'})
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}

export default App