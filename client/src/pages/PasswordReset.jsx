import { useState } from 'react'
import { apiFetch } from '../api.js'

const input = 'w-full rounded-lg border border-slate-300 px-3 py-2'

// With a token: choose a new password. Without one: ask for a reset link
function PasswordReset({ token, onBack }) {
  const [value, setValue] = useState('')
  const [message, setMessage] = useState('')
  const [done, setDone] = useState(false)
  const [busy, setBusy] = useState(false)

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    try {
      const res = await apiFetch(`/api/auth/${token ? 'reset' : 'forgot'}-password`, {
        method: 'POST',
        body: JSON.stringify(token ? { token, password: value } : { email: value }),
      })
      const data = await res.json()
      setMessage(data.message)
      setDone(res.ok)
    } catch {
      setMessage('Cannot reach the server')
    }
    setBusy(false)
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-900 p-4" style={{ fontFamily: '"Instrument Sans", sans-serif' }}>
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl bg-white p-8 text-slate-900 shadow-xl">
        <button type="button" className="text-sm text-slate-500" onClick={onBack}>← Back to log in</button>
        <h1 className="text-2xl font-bold">{token ? 'Choose a new password' : 'Reset your password'}</h1>
        {!done && (
          <>
            <label className="block text-sm">
              {token ? 'New password' : 'Email'}
              <input
                className={input}
                type={token ? 'password' : 'email'}
                autoComplete={token ? 'new-password' : 'email'}
                minLength={token ? 8 : undefined}
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
              />
            </label>
            <button disabled={busy} className="w-full rounded-lg bg-indigo-600 py-2 font-semibold text-white disabled:opacity-50">
              {token ? 'Save password' : 'Send reset link'}
            </button>
          </>
        )}
        {message && <p role="status" className="text-sm text-slate-700">{message}</p>}
      </form>
    </main>
  )
}

export default PasswordReset
