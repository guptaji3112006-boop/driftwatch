# 4. Add DriftWatch to your own Express app

This guide assumes you already have an Express app. If you don't, the [demo](03-first-demo.md) shows the same steps with sample data.

## What the SDK does

The **SDK** is a small package, `@nonchalant/driftwatch-express`. It is middleware: a piece of code that runs on every request. For each **successful JSON response** (status 200 to 299, sent with `res.json`), it:

1. Reads the response's **shape**: field names, types and array structure.
2. Sends only that shape to DriftWatch, in the background, so your API never waits for it.
3. Counts the call for the endpoint, so DriftWatch knows when a route was last used.

**It never sends values.** Your `email` value stays in your app. Field names that look like email addresses or IDs are replaced with `*`.

**Limit:** only responses sent with `res.json()` are checked. Plain text and files are not.

## Step 1: Install the package

In your app's folder:

```powershell
npm install @nonchalant/driftwatch-express
```

Your app must use **Express 5**. Check with `npm ls express`.

## Step 2: Add the middleware

```js
require("dotenv").config();
const express = require("express");
const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

const app = express();
app.use(express.json());

// Add this BEFORE your routes
app.use(
  driftwatchMiddleware({
    endpoint: process.env.DRIFTWATCH_URL,
    apiKey: process.env.DRIFTWATCH_API_KEY,
    onError: (error) => console.warn("DriftWatch:", error.message),
  })
);

app.get("/api/products", (req, res) => {
  res.json([{ id: 1, name: "Laptop", price: 499 }]);
});

app.listen(4000, () => console.log("My API on 4000"));
```

## Step 3: Add the settings

Create `.env` in your app's folder:

```
DRIFTWATCH_URL=http://localhost:5000/api/ingest/events
DRIFTWATCH_API_KEY=paste-your-dw_-key-here
```

For a live DriftWatch site, use its address, for example `https://your-app.onrender.com/api/ingest/events`.

## Step 4: Test it

Run your app, call a route, then open the dashboard. The first call saves the approved version. Change a type and call again to see an alert, as in the [demo](03-first-demo.md).

## All options

| Option | Required | What it does |
|---|---|---|
| `endpoint` | Yes | The full address of DriftWatch's ingest route, ending in `/api/ingest/events` |
| `apiKey` | Yes | The `dw_` key of the project and environment |
| `release` | No | The release name you are running, such as `v2`. Used for [planned changes](06-releases.md) |
| `normalizePath` | No | A function that cleans route names, for routes the built-in rule misses |
| `onError` | No | Called when an event is given up, for logging |

**Route names:** if your route is `/users/:id/orders` and a real call is `/users/42/orders`, DriftWatch records `/users/:id/orders`. Numbers, UUIDs and MongoDB IDs are replaced automatically. For other values, use `normalizePath`:

```js
driftwatchMiddleware({
  endpoint: process.env.DRIFTWATCH_URL,
  apiKey: process.env.DRIFTWATCH_API_KEY,
  normalizePath: (path) => path.replace("/shops/acme", "/shops/:shop"),
});
```

## Safety when the DriftWatch server is down

- Events are sent in the background, so your API responds at normal speed.
- Failed events are retried a few times, then dropped. Dropped events are reported through `onError`.
- Events waiting in memory are lost if your app restarts. This is a known limit.

## Stopping cleanly

Before your app exits, send any waiting events. Save the middleware in a variable, then flush it on shutdown:

```js
const driftwatch = driftwatchMiddleware({
  endpoint: process.env.DRIFTWATCH_URL,
  apiKey: process.env.DRIFTWATCH_API_KEY,
});
app.use(driftwatch);

process.on("SIGINT", async () => {
  await driftwatch.flush();
  process.exit(0);
});
```
