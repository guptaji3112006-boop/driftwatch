# 7. API reference

All routes start with `/api`. For example, `POST /api/auth/login` means `POST http://localhost:5000/api/auth/login` locally.

## How to authenticate

There are three kinds of key. Send them in headers:

| Who | Header | Where you get it |
|---|---|---|
| A logged-in person | `Authorization: Bearer <token>` | `POST /api/auth/login` |
| Your app (sends data) | `x-api-key: dw_…` | Setup and API keys, per environment |
| Release automation | `x-api-key: …` | Setup and API keys, **New release key** |

**Never** put a person's token or the release key in your app's public code.

## Accounts

| Method and route | Body | Returns |
|---|---|---|
| `POST /api/auth/register` | `{ "email", "password" }` (password 8 to 72 characters) | `{ "token" }` |
| `POST /api/auth/login` | `{ "email", "password" }` | `{ "token" }` |
| `GET /api/auth/me` | — (token) | `{ "email", "createdAt" }` |
| `POST /api/auth/change-password` | `{ "currentPassword", "newPassword" }` | `{ "token" }` (new token) |
| `POST /api/auth/sign-out-everywhere` | `{}` | `{ "token" }` (new token) |
| `POST /api/auth/forgot-password` | `{ "email" }` | A generic message, always |
| `POST /api/auth/reset-password` | `{ "token", "password" }` | Confirmation |

A wrong current password returns `403`, not `401`.

## Projects

| Method and route | Body or query | Returns |
|---|---|---|
| `GET /api/projects` | — (token) | Your projects |
| `POST /api/projects` | `{ "name" }` | The project, with its **Production** key (shown once) |
| `POST /api/projects/:id/rotate-key?environment=production` | — (token) | A new key for that environment. Old key stops working. |

`environment` can be `development`, `staging`, `production` or `release`.

## Sending data (used by your app)

| Method and route | Header | Body |
|---|---|---|
| `POST /api/ingest/events` | `x-api-key` | `{ "method", "path", "schema", "release"? }` |
| `POST /api/ingest/hits` | `x-api-key` | `{ "method", "path" }` |

The SDK sends these for you. You only need them if you are writing your own integration.

## Reading data (used by the dashboard)

All of these need a token and `?projectId=…&environment=…` in the query.

| Method and route | Returns |
|---|---|
| `GET /api/drift-stats` | Totals for open alerts |
| `GET /api/drift-events` | Latest 50 alerts |
| `GET /api/drift-events/:id/detail` | Approved and new schemas for one alert |
| `POST /api/drift-events/:id/accept` | Accepts an alert as a new version |
| `POST /api/drift-events/:id/reject` | Rejects an alert |
| `GET /api/versions?method=GET&path=/api/products/` | Version history for one route |
| `GET /api/endpoints` | Call counts and last-called time per route |

Unknown or other users' IDs return `404 Not found`.

## Planned changes

| Method and route | Header | Body |
|---|---|---|
| `POST /api/releases` | release key | The plan, as in [6. Releases](06-releases.md) |
| `POST /api/releases/deployed` | release key | `{ "release", "environment" }` |

## Errors you will see

| Status | Meaning |
|---|---|
| `400` | Something in the request is wrong. The message says what. |
| `401` | Missing or wrong key or token. Log in again, or check the key. |
| `403` | Wrong current password (profile page). |
| `404` | Not found, or it belongs to another account. |
| `409` | Already done, such as a change already accepted, or a duplicate name. |
| `413` | The request is too large. Schemas over about 200 KB are refused. |
| `429` | Too many tries in a short time. Wait, then try again. |
