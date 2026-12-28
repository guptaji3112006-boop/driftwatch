# DriftWatch

Real-time API drift and unused endpoint monitor for Express apps.

## Features

- Detects type changes, removed fields, new fields and nullable fields
- Sends only the structure of responses, not their values
- Remembers types already seen, to reduce repeat alerts
- Tracks calls per route and marks idle routes as unused
- Live dashboard with search and severity filter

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
DRIFTWATCH_API_KEY=choose-a-long-random-key
# optional, default is 43200 (30 days)
UNUSED_AFTER_MINUTES=43200
```

`demo-api/.env`

```
DRIFTWATCH_URL=http://localhost:5000/api/ingest/events
DRIFTWATCH_API_KEY=same-key-as-server
```

Run each command in its own terminal:

```bash
npm run dev -w server
npm run dev -w demo-api
npm run dev -w client
```

Open http://localhost:4000/api/products, then the dashboard at http://localhost:5173.

## Using the SDK

The SDK is a local package in this repo (not published on npm).

```js
const { driftwatchMiddleware } = require("driftwatch-express");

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
npm test -w schema-engine
npm test -w driftwatch-express
```

## Current limitations

- The dashboard has no login, so run it only locally
- One shared API key
- Drift is checked only on successful JSON responses sent with `res.json`
- Routes that were never called are not listed

## Planned

Login and projects, per-project API keys, environments, and startup route registration.