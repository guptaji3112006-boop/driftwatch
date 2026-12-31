import { useState } from 'react'
import App from './App.jsx';
import Landing from './pages/Landing.jsx'
import PasswordReset from './pages/PasswordReset.jsx'
import { apiFetch } from './api.js'

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2'

function Root() {
  const [token, setToken] = useState(localStorage.getItem('token'))
  const [mode, setMode] = useState(null) // null shows the landing page
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  // The emailed link ends with #reset=<token>
  const [resetToken, setResetToken] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get('reset'))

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
    setMode(null);
  }

  function backToLogin() {
    window.history.replaceState(null, '', '/')
    localStorage.removeItem('token')
    setResetToken(null)
    setToken(null)
    show('login')
  }

  if (resetToken) return <PasswordReset token={resetToken} onBack={backToLogin} />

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

  function show(next) {
    setError('')
    setPassword('')
    setMode(next)
  }

  if (mode === 'forgot') return <PasswordReset onBack={() => show('login')} />

  if (!mode) {
    return <Landing onLogin={() => show('login')} onRegister={() => show('register')} />
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 p-4" style={{ fontFamily: '"Instrument Sans", sans-serif' }}>
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 text-slate-900 shadow-xl">
        <button type="button" className="text-sm text-slate-500" onClick={() => show(null)}>← Back</button>
        <h1 className="text-2xl font-bold">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
        <label className="block text-sm">
          Email
          <input className={input} type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className="block text-sm">
          Password
          <input className={input} type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="8+ characters" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        {mode === 'login' && (
          <button type="button" className="text-sm text-indigo-600" onClick={() => show('forgot')}>
            Forgot password?
          </button>
        )}
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white">
          {mode === 'login' ? 'Log in' : 'Register'}
        </button>
        <button type="button" className="w-full text-sm text-indigo-600" onClick={() => show(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Create an account' : 'I already have an account'}
        </button>
      </form>
    </main>
  )
}

export default Root
