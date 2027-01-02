import { useEffect, useState } from "react";
import { apiFetch } from "../api.js";
import { card, control } from "../ui.js";

const button =
  "rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

// Shows a success message after the page reloads with a new token
const FLASH = "dw-flash";

function Profile() {
  const [account, setAccount] = useState(null);
  const [failed, setFailed] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [message, setMessage] = useState(() => {
    const saved = sessionStorage.getItem(FLASH) || "";
    sessionStorage.removeItem(FLASH);
    return saved;
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiFetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setAccount)
      .catch(() => setFailed(true));
  }, []);

  // The server returns a new token, so this browser stays signed in
  function keepSession(token, text) {
    localStorage.setItem("token", token);
    sessionStorage.setItem(FLASH, text);
    window.location.reload();
  }

  async function changePassword(e) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (next !== confirm) return setError("The new passwords do not match.");

    setBusy(true);
    try {
      const res = await apiFetch("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.message);
      keepSession(data.token, "Password changed. Other devices have been signed out.");
    } catch {
      setError("Cannot reach the server.");
    } finally {
      setBusy(false);
    }
  }

  async function signOutEverywhere() {
    if (!window.confirm("Sign out of every device, including this one? Your API keys are not affected.")) return;
    setError("");
    setBusy(true);
    try {
      const res = await apiFetch("/api/auth/sign-out-everywhere", { method: "POST", body: "{}" });
      const data = await res.json();
      if (!res.ok) return setError(data.message);
      keepSession(data.token, "Signed out of all other devices.");
    } catch {
      setError("Cannot reach the server.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-bold">Profile</h1>
        <p className="text-sm text-slate-500">Your account and sign-in settings.</p>
      </div>

      {message && <p role="status" className="rounded-lg bg-green-100 p-3 text-sm text-green-800">{message}</p>}
      {failed && <p role="alert" className="rounded-lg bg-red-100 p-3 text-sm text-red-800">Could not load your account. Try again in a moment.</p>}

      <section className={card}>
        <h2 className="mb-3 font-semibold">Account</h2>
        <dl className="grid gap-2 text-sm sm:grid-cols-[10rem_1fr]">
          <dt className="text-slate-500">Email</dt>
          <dd>{account?.email || "…"}</dd>
          <dt className="text-slate-500">Member since</dt>
          <dd>{account ? new Date(account.createdAt).toLocaleDateString() : "…"}</dd>
        </dl>
      </section>

      <section className={card}>
        <h2 className="mb-3 font-semibold">Change password</h2>
        <form onSubmit={changePassword} className="grid max-w-md gap-3 text-sm">
          <label className="grid gap-1">
            Current password
            <input className={control} type="password" autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
          </label>
          <label className="grid gap-1">
            New password
            <input className={control} type="password" autoComplete="new-password" required minLength={8} placeholder="8+ characters" value={next} onChange={(e) => setNext(e.target.value)} />
          </label>
          <label className="grid gap-1">
            Confirm new password
            <input className={control} type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </label>
          {error && <p role="alert" className="text-red-700">{error}</p>}
          <div>
            <button className={button} disabled={busy}>Change password</button>
          </div>
        </form>
      </section>

      <section className={card}>
        <h2 className="mb-2 font-semibold">Sessions</h2>
        <p className="mb-3 text-sm text-slate-500">
          If you think someone else has your password, sign out everywhere. Your projects and API keys stay as they are.
        </p>
        <button type="button" onClick={signOutEverywhere} disabled={busy} className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50">
          Sign out everywhere
        </button>
      </section>
    </>
  );
}

export default Profile;
