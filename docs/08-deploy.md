# 8. Deploy online (Render)

This puts DriftWatch on the internet with one free web service and your MongoDB Atlas database. You need a GitHub account with the code pushed to it.

## Before you start

- Your code is on GitHub, and `.env` files are **not** in it.
- Your MongoDB Atlas connection string works on your computer.
- You have a JWT secret. Make a new one for the live site, not the same as on your computer.

## Step 1: Create the web service

1. Go to https://render.com and sign up with GitHub.
2. Click **New** → **Web Service**, then pick your `driftwatch` repository.
3. Fill in:

| Setting | Value |
|---|---|
| Runtime | Node |
| Region | Any |
| Build Command | `npm install && npm run build -w client` |
| Start Command | `npm start -w server` |
| Instance type | Free |

## Step 2: Add environment variables

Under **Environment**, add:

| Key | Value |
|---|---|
| `NODE_VERSION` | `22` |
| `MONGO_URI` | your Atlas connection string |
| `JWT_SECRET` | a new long random text |
| `APP_URL` | your Render address, such as `https://driftwatch-abc.onrender.com` (no slash at the end) |

For password reset emails, also add `BREVO_API_KEY` and `MAIL_FROM` (the sender address you verified in Brevo). Without them, reset emails fail, and the app still works.

Do **not** add `PORT`. Render sets it itself.

## Step 3: Allow Render to reach the database

Render's address changes, so in Atlas **Network access**, allow access from anywhere (for learning), or add the addresses Render lists for your service.

## Step 4: Deploy

Click **Create Web Service**. Wait for the log to show `MongoDB connected` and `Server running on …`. Then open your Render address.

## Step 5: Point your app at the live site

In your app's `.env`, use your live address:

```
DRIFTWATCH_URL=https://driftwatch-abc.onrender.com/api/ingest/events
DRIFTWATCH_API_KEY=a-key-from-your-live-project
```

A project you created on your computer does not exist on the live site. Create a new project there.

## Things to know

- **Free services sleep** after about 15 minutes with no visitors. The first load after that can take about a minute. Open the site a few minutes before showing it to anyone.
- Events sent while the service is asleep may be delayed or lost. Check the dashboard after a wake-up.
- Rate limits are stored in memory, so they reset when the service restarts.
- Every code change you push is deployed automatically.
