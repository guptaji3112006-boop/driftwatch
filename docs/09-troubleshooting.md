# 9. Troubleshooting

Find your symptom, then follow the steps. If nothing here helps, copy the **first red error** from the terminal and ask for help with that text.

## Installation and startup

**`node` is not recognized, or the version is not 22.**
Install Node.js 22 (LTS) from https://nodejs.org, then close and reopen the terminal. Check with `node -v`.

**`Cannot find module './routes/drift'` or `MODULE_NOT_FOUND`.**
A file name is wrong, or the file is missing. Names are case-sensitive on servers: `Usage.js` is not `usage.js`. Check the file name and capitals exactly as the `require` line writes them.

**`JWT_SECRET is missing in server/.env`.**
Add `JWT_SECRET=` with a long random text to `server/.env`. The file must be inside the `server` folder.

**`MongoDB connection error`.**
- Check `MONGO_URI`: the password must match Atlas, and special characters must be encoded (see [Setup](02-setup.md)).
- In Atlas **Network access**, your computer's address must be allowed.
- Make sure the database user has permission to read and write.

**`Error: listen EADDRINUSE` (port already in use).**
Another program uses that port. Close the old terminal, or restart your computer. Ports: backend 5000, dashboard 5173, demo API 4000.

**Changes do not take effect.**
- After editing `.env`, restart that terminal.
- After changing code in `packages/`, restart the demo API by hand, because it does not watch that folder.

## The dashboard

**`http proxy error: /api/…` and `ECONNREFUSED`.**
The dashboard cannot reach the backend. The backend terminal has stopped or shows an error. Start it again with `npm run dev -w server` and read its first error.

**The page says "Offline" or "Cannot reach the DriftWatch server".**
Same cause as above. The dashboard retries by itself.

**Log in says "Invalid email or password".**
Check the email spelling. Passwords are case-sensitive. If you forgot it, use **Forgot password?**.

**"Too many attempts. Try again in 15 minutes".**
Too many wrong passwords came from your internet address. Wait 15 minutes.

**"Too many new accounts. Try again later".**
Five accounts per hour are allowed from one address. Wait, or raise `REGISTER_LIMIT` for your own testing.

**You are logged out when you refresh.**
Your login expired (after one day), or you changed your password on another device, which ends other logins. Log in again.

**You don't see any alerts after calling the demo API.**
1. The first call only saves the starting shape. Change a type and call again.
2. The **project** and **environment** at the top of the dashboard must match the key in `demo-api/.env`.
3. Open the demo API terminal. `DriftWatch: … 401` means the key is wrong. `DriftWatch: fetch failed` means the backend is not running.

**The alert says `number → number|string` but you expected `number → string`.**
Some items still have the old type. Make every item use the new type, then call again.

**No alert, and the demo API says nothing.**
If the new shape equals an approved shape, DriftWatch sees nothing new. For example, if `price` was text in the first response, text is already approved. Create a new project or start again with numbers.

**A route I called does not appear in Endpoints.**
Only routes that were called appear. Call it once and refresh.

**A route shows as Unused.**
It has not been called for 30 days, or the limit you set. This is a hint, not a command to delete the route.

**Accepting an alert says it's no longer open (409).**
Someone (or you in another tab) already reviewed it, or a newer version was accepted. Refresh the page.

**Duplicate key error (`E11000`) in the backend terminal.**
An old database index is in the way. Restart the backend once: it removes old indexes at startup. If it still happens, drop the `usages` and `endpoints` collections in MongoDB Compass, then restart.

**The key box is gone and you lost the key.**
Keys are shown only once. Click **New production key** (or the key for that environment) and update your app.

## Live site

**The live site is slow on first load.**
The free service was asleep. Wait about a minute, then refresh.

**Render says "Failed deploy".**
Open the deploy **Logs** and read the first error. Usually it is a missing environment variable (`MONGO_URI`, `JWT_SECRET`) or a database access problem.

**Password reset email never arrives.**
Check spam. Then check that `BREVO_API_KEY`, `MAIL_FROM` and `APP_URL` are set on Render, and that `MAIL_FROM` is verified in Brevo.

## Windows tips

- Use `curl.exe`, not `curl`, in PowerShell. Plain `curl` is an alias for a different command.
- In PowerShell, set a variable with `$env:NAME="value"`, and use it in the same terminal.
- If you see `running scripts is disabled on this system`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`, then answer `Y`.
