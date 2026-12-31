# @nonchalant/driftwatch-express

Express 5 middleware for [DriftWatch](https://github.com/guptaji3112006-boop/driftwatch). It reports the structure of your JSON responses and which routes are called.

## Setup

1. Register at https://driftwatch-gcjr.onrender.com, create a project and copy its API key.
2. Install: `npm install @nonchalant/driftwatch-express`
3. Add the middleware **before** your routes:

```js
const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

app.use(
  driftwatchMiddleware({
    endpoint: "https://driftwatch-gcjr.onrender.com/api/ingest/events",
    apiKey: process.env.DRIFTWATCH_API_KEY,
    onError: (error) => console.warn("DriftWatch:", error.message),
  })
);
```

## Options

- `endpoint`, `apiKey`: where to send data, and your project key.
- `release`: the release name, if you declare planned changes.
- `normalizePath`: a function that cleans route names containing other kinds of IDs.
- `onError`: called when an event is given up.

## What is sent

Route names, field names and types, status codes and timing. Response values are not sent. Field names that look like emails or IDs become `*`, but other data used as field names is still sent.

Only successful `res.json` responses are checked for drift. Events waiting to be sent are lost if your app restarts.
