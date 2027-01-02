# Dashboard guide

Sign in at **https://driftwatch-gcjr.onrender.com**.

## The top bar

- **Project:** the API you are looking at. Each project has its own alerts, routes and keys.
- **Environment:** **Development**, **Staging** or **Production**. Each environment has its own data.
- **Live / Offline:** whether the dashboard can reach DriftWatch. It refreshes every 3 seconds.
- **Menu** (phones): opens the sidebar.

## Overview

Three totals for the selected project and environment:

- **Open alerts:** alerts you have not decided on yet.
- **Open breaking changes:** breaking changes inside those alerts.
- **Endpoints with alerts:** routes with at least one open alert.

Below the totals are your three most recent alerts.

## Schema changes

All alerts, with search and filters:

- **Search** by route name.
- **Severity** filter: breaking, non-breaking, warning.
- **Status** filter: open, accepted, rejected, superseded.

Each alert has these buttons:

| Button | What it does |
|---|---|
| **Show schema comparison** | Shows the approved and new shapes side by side. Green: added. Red: removed. Amber: type changed. Tick **Show unchanged fields** to see everything. |
| **Accept as new version** | Makes the new shape the approved one. |
| **Reject** | Keeps the current approved shape. The alert closes. |
| **Version history** | Lists every approved version, when it was created, and whether it came from a release. |

## Endpoints

One row per route, with:

- the method and route name,
- the number of calls,
- when it was last called,
- **Active** or **Unused**.

A route becomes **Unused** after 30 days without a call. Click a route to open its page, which shows its approved schema, calls, open alerts and version history.

**Note:** a route only appears after it has been called at least once.

## Setup and API keys

- **Create project:** type a name and click **Create**.
- **New production / development / staging key:** replaces the key for that environment. The old key stops working immediately.
- **New release key:** a separate key used only for planned changes. See [Planned changes](4-releases.md). Never put it in your app.

Keys are shown once. Copy them when they appear.

## Help

A checklist that ticks off as you finish setup, and answers to common questions.

## Profile

- **Account:** your email and when you joined.
- **Change password:** enter your current password, then the new one twice. Your other logins end.
- **Sign out everywhere:** ends every login, including on other devices. Your projects and keys are not affected.

## Coming soon

**Alerts**, **Usage analytics** and **Settings** are planned. They appear in the sidebar but cannot be opened yet.

## Words on the dashboard

| Word | Meaning |
|---|---|
| **Breaking** | An existing app could fail, such as a removed field or a changed type |
| **Non-breaking** | Safe to ignore, such as a new field |
| **Warning** | Worth checking, such as a field that can now be `null` |
| **Open** | Waiting for your decision |
| **Accepted** | You approved the new shape |
| **Rejected** | You kept the old shape |
| **Superseded** | Replaced by a newer approved version |
