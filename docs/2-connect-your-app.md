# Connect your app

This page covers everything the `@nonchalant/driftwatch-express` package does, and what it sends.

## How it works

For each **successful JSON response** (status 200 to 299, sent with `res.json()`), the package:

1. Reads the response's **shape**: field names, their types, and how arrays are built.
2. Sends that shape to DriftWatch in the background.
3. Counts the call, so DriftWatch knows when each route was last used.

The package does not slow your API down. If DriftWatch cannot be reached, your users are not affected.

**Only `res.json()` responses are checked.** Plain text, files and streamed data are not.

## Options

| Option | Required | What it does |
|---|---|---|
| `endpoint` | Yes | The address of the ingest route. Use `https://driftwatch-gcjr.onrender.com/api/ingest/events` |
| `apiKey` | Yes | The key of your project and environment (starts with `dw_`) |
| `release` | No | The release your app is running, such as `v2`. See [Planned changes](4-releases.md) |
| `normalizePath` | No | A function that cleans route names. Use it for routes the built-in rule misses |
| `onError` | No | A function called when an event cannot be sent, for logging |

### Example with all the options

```js
app.use(
  driftwatchMiddleware({
    endpoint: process.env.DRIFTWATCH_URL,
    apiKey: process.env.DRIFTWATCH_API_KEY,
    release: process.env.DRIFTWATCH_RELEASE,
    normalizePath: (path) => path.replace("/shops/acme", "/shops/:shop"),
    onError: (error) => console.warn("DriftWatch:", error.message),
  })
);
```

### Route names

DriftWatch names routes by their pattern, not their values. For example, `/users/42/orders` is recorded as `/users/:id/orders`. Numbers, UUIDs and MongoDB IDs are replaced automatically. For other values, use `normalizePath`.

## What is sent, and what is not

| Sent | Not sent |
|---|---|
| Route pattern and method (`GET /users/:id/orders`) | Your response values, such as an email address or a price |
| Field names and their types (`email: string`) | Request bodies and headers |
| Array and object structure | Passwords, tokens or cookies |
| Status code and response time | |
| Your release name, if set | |

**Field names that look personal are hidden.** If a key looks like an email address, a number or an ID, DriftWatch replaces it with `*`. For example, `{ "jane@example.com": 1 }` is recorded as `*`.

**Field names are still stored.** Avoid putting personal data into field names, such as using an email address as a key.

## Environments

Use a separate key for each environment. Each key has its own approved versions, alerts and call counts, so changes in development never show up in production.

1. In DriftWatch, open **Setup and API keys**.
2. Choose the environment in the top bar, then click **New development key** (or **New staging key**).
3. Put each key in the matching environment's settings:

```
# development .env
DRIFTWATCH_API_KEY=dw_your-development-key

# production .env
DRIFTWATCH_API_KEY=dw_your-production-key
```

The key decides the environment. You cannot send development data into production by changing a setting.

## Limits

| Limit | Value |
|---|---|
| Events per minute, per project and environment | 600 |
| Largest schema accepted | About 200 KB |
| Retries when DriftWatch is unreachable | A few attempts, then the event is dropped and `onError` is called |

If DriftWatch is unreachable for a long time, some events may be lost. Your API is not affected.

## Stopping your app cleanly

If your app stops on purpose (for example during a deploy), send waiting events first:

```js
const driftwatch = driftwatchMiddleware({
  endpoint: process.env.DRIFTWATCH_URL,
  apiKey: process.env.DRIFTWATCH_API_KEY,
});
app.use(driftwatch);

process.on("SIGTERM", async () => {
  await driftwatch.flush();
  process.exit(0);
});
```

## Rename or rotate a key

If a key leaks, go to **Setup and API keys**, choose the environment and click the **New … key** button. The old key stops working immediately, so update your app and restart it straight away.
