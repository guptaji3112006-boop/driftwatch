# Troubleshooting

## Setup

**The package will not install, or says it needs Express 5.**
Check your Express version with `npm ls express`. DriftWatch needs Express 5. Upgrade with `npm install express@5`, and test your app.

**I don't see any alerts after I call my API.**
1. The first response is saved as your approved version. It never alerts. Change a type, restart your app, and call again.
2. Check that the **project** and **environment** at the top of the dashboard match the key in your `.env` file.
3. Check that your app prints no `DriftWatch:` warning. A `401` warning means the key is wrong.

**My route does not appear in Endpoints.**
A route appears only after it has been called. Call it once and refresh the page.

**My alert says `number → number|string`, but I expected `number → string`.**
Some items still have the old type. Make every item use the new type, restart your app, and call it again.

**Nothing happens when I change the type.**
If the new type was already approved earlier, DriftWatch sees nothing new. Check **Version history** on the route's page to see what is already approved.

## Keys

**I lost my key.**
Keys are shown only once. Go to **Setup and API keys**, choose the environment and click the **New … key** button. Update your app, because the old key stops working.

**My app says `401 Invalid API key`.**
The key is wrong, was replaced, or belongs to another environment. Copy the current key for that environment, update your settings, and restart the app.

**I think my key leaked.**
Create a new key right away (**Setup and API keys**). The old key stops working immediately.

## Account

**I forgot my password.**
On the login page, click **Forgot password?**. Check your spam folder for the email. The link works once and expires after 30 minutes.

**"Too many attempts. Try again in 15 minutes."**
Too many wrong passwords came from your internet connection. Wait 15 minutes.

**"Too many new accounts. Try again later."**
Only a few new accounts can be created from one connection each hour. Try again later.

**I was signed out.**
Your login lasts one day. Signing out everywhere, or changing your password, also ends other logins. Sign in again.

## Dashboard

**The top bar says "Offline".**
The dashboard cannot reach DriftWatch. It tries again by itself. If it stays offline, the service may be restarting. Wait a few minutes.

**The first page load is slow.**
The free service sleeps when no one has used it for a while. The first visit can take about a minute. Later visits are fast.

**A route shows as Unused.**
It has not been called for 30 days. This is a reminder, not a command to delete it. Check that nobody still needs it, such as a yearly job.

**I get "This alert is no longer open".**
Someone already reviewed it, or a newer version was accepted. Refresh the page.

## Planned changes

**The release registration returns `401`.**
Use the **release key**, not your API key. Create one with **New release key**.

**The release registers, but the change is not accepted.**
Check that:
- the change matches the plan exactly (route, field, and the old and new types),
- your app sends the release name in `DRIFTWATCH_RELEASE`,
- at least three responses have been sent with the new shape,
- if you chose confirmation, your deploy process has called `/api/releases/deployed`.

## Still stuck?

Note the exact message you see, the page you are on, and the steps you took. Send them to the DriftWatch support contact on the site.
