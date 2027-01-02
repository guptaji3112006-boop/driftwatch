# 5. Dashboard guide

Open http://localhost:5173 (or your live address) after you log in.

## The top bar

- **Project:** choose which project you are looking at. Each project has its own alerts, routes and keys.
- **Environment:** **Development**, **Staging** or **Production**. Each has a separate key, separate approved versions and separate alerts. Data from your development key never appears under Production.
- **Live / Offline:** shows whether the dashboard can reach the server. It refreshes every 3 seconds.
- **Menu** (phones only): opens the sidebar.

## Sidebar pages

### Overview

Three totals for the selected project and environment:

- **Open alerts:** alerts not yet accepted, rejected or replaced.
- **Open breaking changes:** breaking changes inside open alerts.
- **Endpoints with alerts:** routes with at least one open alert.

Below the totals, the three most recent alerts appear.

### Schema changes

All alerts, with search and filters:

- Search by route.
- Filter by **severity** (breaking, non-breaking, warning).
- Filter by **status** (open, accepted, rejected, superseded).

Each alert has these buttons:

| Button | What it does |
|---|---|
| **Show schema comparison** | Shows the approved and observed schemas side by side. Green: added. Red: removed. Amber: type changed. Tick **Show unchanged fields** to see everything. |
| **Accept as new version** | Makes the new shape the approved version. |
| **Reject** | Keeps the current approved version. |
| **Version history** | Lists earlier approved versions, with when and how each was created. |

### Endpoints

One row per route: method, route name, call count, last called time, and **Active** or **Unused**.

- A route is **Unused** after 30 days without a call, by default. Change this with `UNUSED_AFTER_MINUTES` in the backend `.env`.
- Click a route to open its page. It shows the approved schema, calls, open alerts and full version history.

**Important:** a route only appears after it has been called at least once. DriftWatch cannot see routes that nobody has called.

### Setup and API keys

- **Create project:** type a name and click **Create**.
- **New production key / New development key / New staging key:** creates a new key for the selected environment. The old key for that environment stops working at once, so update your app first or right after.
- **New release key:** a separate key used only to register planned releases. Never put it in your app.
- **Copy** the key shown in the yellow box. It is not shown again.

### Help

A checklist that ticks itself off as you complete setup, and answers to common questions.

### Profile

- **Account:** your email and the date you joined.
- **Change password:** enter your current password, then the new one twice. Your other logins end.
- **Sign out everywhere:** ends all logins, including other browsers. Your projects and keys are not affected.

### Coming soon

Alerts, Usage analytics and Settings appear in the sidebar but are not available yet.

## Words on the dashboard

| Word | Meaning |
|---|---|
| **Breaking** | An existing app could fail, such as a removed field or a changed type |
| **Non-breaking** | Safe to ignore, such as a new field |
| **Warning** | Worth checking, such as a field that can now be `null` |
| **Open** | Waiting for your decision |
| **Accepted** | You approved the new shape |
| **Rejected** | You kept the old shape |
| **Superseded** | Replaced by a newer approved version, so this alert no longer applies |
| **Approved version** | The shape DriftWatch compares new responses with |
