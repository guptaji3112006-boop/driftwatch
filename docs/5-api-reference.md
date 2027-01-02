# API reference

## What this page is for

DriftWatch has a web interface, and it also has an **API**: a set of web addresses that programs can call. You only need this page if you are building your own integration, such as a script that reads alerts or a tool that registers releases.

**Most users do not need it.** The SDK and the dashboard do everything for you.

## Base address

```
https://driftwatch-gcjr.onrender.com
```

All routes start with `/api`.

## Keys and logins

| Who is calling | Send this in a header | Where it comes from |
|---|---|---|
| A signed-in person | `Authorization: Bearer <token>` | `POST /api/auth/login` |
| Your app, sending data | `x-api-key: dw_…` | **Setup and API keys**, per environment |
| Your release process | `x-api-key: …` | **New release key** |

Never put a login token or a release key in code that runs in a browser or ships to customers.

## Accounts

| Route | Body | Returns |
|---|---|---|
| `POST /api/auth/register` | `{ "email", "password" }`, password 8 to 72 characters | `{ "token" }` |
| `POST /api/auth/login` | `{ "email", "password" }` | `{ "token" }` |
| `GET /api/auth/me` | none, needs token | `{ "email", "createdAt" }` |
| `POST /api/auth/change-password` | `{ "currentPassword", "newPassword" }` | `{ "token" }`, a new token |
| `POST /api/auth/sign-out-everywhere` | `{}` | `{ "token" }`, a new token |
| `POST /api/auth/forgot-password` | `{ "email" }` | A general message |
| `POST /api/auth/reset-password` | `{ "token", "password" }` | Confirmation |

## Projects and keys

| Route | Needs | What it does |
|---|---|---|
| `GET /api/projects` | token | Lists your projects |
| `POST /api/projects` | token, `{ "name" }` | Creates a project and returns its first key, once |
| `POST /api/projects/:id/rotate-key?environment=production` | token | Creates a new key for one environment. The old key stops working |

`environment` can be `development`, `staging`, `production`, or `release` for release keys.

## Sending data (used by the SDK)

| Route | Needs | Body |
|---|---|---|
| `POST /api/ingest/events` | `x-api-key` | `{ "method", "path", "schema", "release"? }` |
| `POST /api/ingest/hits` | `x-api-key` | `{ "method", "path" }` |

The SDK sends these for you.

## Reading data (used by the dashboard)

These need a token, plus `projectId` and `environment` in the query, for example `?projectId=…&environment=production`.

| Route | What it returns |
|---|---|
| `GET /api/drift-stats` | Totals of open alerts |
| `GET /api/drift-events` | The latest 50 alerts |
| `GET /api/drift-events/:id/detail` | The approved and new shapes for one alert |
| `POST /api/drift-events/:id/accept` | Accepts an alert as a new version |
| `POST /api/drift-events/:id/reject` | Rejects an alert |
| `GET /api/versions?method=GET&path=/api/products/` | Version history of one route |
| `GET /api/endpoints` | Call counts and last-called time of each route |

Alerts that belong to another account return `404 Not found`.

## Planned changes

| Route | Needs | Body |
|---|---|---|
| `POST /api/releases` | release key | The plan, see [Planned changes](4-releases.md) |
| `POST /api/releases/deployed` | release key | `{ "release", "environment" }` |

## Error codes

| Code | Meaning |
|---|---|
| `400` | Something in the request is wrong. The message says what |
| `401` | Missing or wrong key or token |
| `403` | Wrong current password (profile page) |
| `404` | Not found, or it belongs to another account |
| `409` | Already done, such as an alert that was already reviewed |
| `413` | The request is too large. Schemas above about 200 KB are refused |
| `429` | Too many requests in a short time. Wait and try again |
