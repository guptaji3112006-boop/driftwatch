# DriftWatch

Real-time API drift and unused endpoint monitor for Express apps.

## Features

- Detects type changes, removed fields, new fields and nullable fields
- Sends only the structure of responses, not their values
- Keeps an approved schema for each route, which never changes by itself
- Groups repeated differences into one alert, which you accept or reject
- Keeps a version history of approved schemas
- Tracks calls per route and marks idle routes as unused
- Register and login, with hashed passwords and JWT
- Projects with their own API keys and private data
- Limits failed logins, new accounts and incoming events
- Password reset by email, which also ends older logins
- Development, Staging and Production, each with its own API key, versions and alerts
- Create or replace an API key from the dashboard
- Declare planned changes per release, so they are accepted without clicking

## Screenshots

![Dashboard](screenshots/dashboard.png)

## How it works

```
Your Express API + SDK  ->  DriftWatch server  ->  MongoDB
                                   |
                            React dashboard
```

## Tech stack

MongoDB, Express, React (Vite, Tailwind CSS), Node.js

## Setup

You need a recent Node.js version and MongoDB.

```bash
git clone https://github.com/guptaji3112006-boop/driftwatch.git
cd driftwatch
npm install
```

`server/.env`

```
PORT=5000
MONGO_URI=your-mongodb-connection-string
JWT_SECRET=choose-a-long-random-secret
# optional, default is 43200 (30 days)
UNUSED_AFTER_MINUTES=43200
# password reset emails (Brevo)
APP_URL=http://localhost:5173
BREVO_API_KEY=your-brevo-api-key
MAIL_FROM=your-verified-sender@example.com
```

Start the server and dashboard, each in its own terminal:

```bash
npm run dev -w server
npm run dev -w client
```

Open http://localhost:5173, register, create a project and copy its Production key. For another environment, select it and click **New key**. The key you put in your app decides which environment receives the data.

`demo-api/.env`

```
DRIFTWATCH_URL=http://localhost:5000/api/ingest/events
DRIFTWATCH_API_KEY=your-project-api-key
```

Then run `npm run dev -w demo-api` and open http://localhost:4000/api/products.

## Using the SDK

```bash
npm install @nonchalant/driftwatch-express
```

```js
const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

app.use(
  driftwatchMiddleware({
    endpoint: process.env.DRIFTWATCH_URL,
    apiKey: process.env.DRIFTWATCH_API_KEY,
  })
);
```

Add it before your routes.

## Tests

```bash
npm test -w @nonchalant/driftwatch-schema
npm test -w @nonchalant/driftwatch-express
npm test -w server
```

## Planned changes (releases)

1. Copy `drift.example.json` to `drift.json` and list the changes you intend to make.
2. On the dashboard, create a **release key**.
3. Register the release (PowerShell):

```powershell
$env:DRIFTWATCH_SERVER="http://localhost:5000"
$env:DRIFTWATCH_RELEASE_KEY="your-release-key"
node scripts/register-release.js drift.json
```

4. Give your app the same name, for example `DRIFTWATCH_RELEASE=v2`, and deploy.

Every change in a response must be declared exactly, or nothing is accepted and you get an alert.

A declared change is accepted only after 3 matching responses from that release (set `RELEASE_MIN_SAMPLES` to change this). To also require a successful deployment, add `"confirm": true` to your release file, then call this after your health checks pass:

```powershell
Invoke-RestMethod -Method Post -Uri "$env:DRIFTWATCH_SERVER/api/releases/deployed" `
  -Headers @{ "x-api-key" = $env:DRIFTWATCH_RELEASE_KEY } `
  -ContentType "application/json" -Body '{"release":"v2","environment":"production"}'
```

## Current limitations

- The SDK retries for about two minutes; events still waiting are lost if your app restarts

- One API key per environment
- Each project accepts 600 ingestion requests a minute (each monitored call sends up to 2); extra data is dropped
- The event ingestion limit is kept in memory, so it resets on restart
- No team roles
- Release approval is declared by hand; there is no CI integration or rollback yet
- During a rolling deployment, servers still running the old code can raise alerts
- The first response becomes version 1, so start with your API in its correct shape
- A field that only sometimes appears raises an alert until you accept it once
- Real IDs in mounted paths are recognised only if they look like numbers, UUIDs or MongoDB IDs; use the `normalizePath` option for others
- Field names that look like emails or IDs are replaced with `*`; other data used as keys is still sent
- Drift is checked only on successful responses sent with `res.json`
- Routes that were never called are not listed

## Planned

Deployment verification and rollback for releases, and a standalone Node.js agent.