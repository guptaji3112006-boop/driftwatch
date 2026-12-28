import { useState } from 'react'
import App from './App.jsx'
import { apiFetch } from './api.js'

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2'

function Root() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [mode, setMode] = useState('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    try {
      const res = await apiFetch(`/api/auth/${mode}`, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.message)
      localStorage.setItem('token', data.token)
      setPassword('')
      setToken(data.token)
    } catch {
      setError('Cannot reach the server')
    }
  }

  function logout() {
    localStorage.removeItem('token')
    setToken(null)
  }

  if (token) {
    return (
      <>
        <button onClick={logout} className="fixed right-4 bottom-4 rounded-lg bg-slate-800 px-4 py-2 text-sm text-white">
          Log out
        </button>
        <App />
      </>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">DriftWatch</h1>
        <input className={input} type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <input className={input} type="password" placeholder="Password (8+ characters)" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded-lg bg-indigo-600 py-2 text-white">
          {mode === 'login' ? 'Log in' : 'Register'}
        </button>
        <button type="button" className="w-full text-sm text-indigo-600" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}>
          {mode === 'login' ? 'Create an account' : 'I already have an account'}
        </button>
      </form>
    </main>
  )
}

export default Root