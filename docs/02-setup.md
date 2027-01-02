# 2. Set up on your computer

Follow the steps in order. Each step ends with **What you should see**.

## Step 1: Get the code

Open a terminal and run:

```powershell
cd "D:\My Project"
git clone https://github.com/guptaji3112006-boop/driftwatch.git
cd driftwatch
```

**What you should see:** a new folder called `driftwatch`, and the prompt now ends with `driftwatch>`.

No Git? Download the ZIP from GitHub (green **Code** button, then **Download ZIP**), unzip it, and open that folder.

## Step 2: Install the packages

Still in the `driftwatch` folder:

```powershell
npm install
```

This takes a few minutes and downloads everything for the backend, the frontend and the demo.

**What you should see:** a message ending with `added … packages`. Warnings are fine. Errors in red are not; see [Troubleshooting](09-troubleshooting.md).

## Step 3: Create a free MongoDB database

1. Go to https://www.mongodb.com/cloud/atlas and sign up.
2. Click **Build a database**, choose **M0 (Free)**, pick a region near you, and create it.
3. **Database access:** add a user, for example `driftuser`. Choose a strong password and **write it down**.
4. **Network access:** click **Add IP address** and then **Allow access from anywhere**. This is fine for learning. Do not use it for real customer data.
5. Click **Connect** on your cluster, then **Drivers**, and copy the connection string. It looks like this:

```
mongodb+srv://driftuser:<password>@cluster0.abcde.mongodb.net/?retryWrites=true&w=majority
```

Replace `<password>` with your password. Add the database name `driftwatch` just before the `?`:

```
mongodb+srv://driftuser:YourPassword@cluster0.abcde.mongodb.net/driftwatch?retryWrites=true&w=majority
```

If your password contains `@`, `#` or `/`, replace them with `%40`, `%23` and `%2F`.

## Step 4: Create the backend settings file

Create a file called `.env` inside the **`server`** folder (not the main folder). Its contents:

```
PORT=5000
MONGO_URI=paste-your-connection-string-here
JWT_SECRET=paste-a-long-random-text-here
```

To make a random `JWT_SECRET`, run this and copy the result:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Important:** the server refuses to start without `JWT_SECRET`.

Optional settings, which you can add later:

| Setting | What it does | Default |
|---|---|---|
| `UNUSED_AFTER_MINUTES` | Minutes without calls before a route shows as **Unused** | `43200` (30 days) |
| `REGISTER_LIMIT` | New accounts allowed per hour from one internet address | `5` |
| `INGEST_LIMIT` | Events per minute for each project and environment | `600` |
| `RELEASE_MIN_SAMPLES` | Matching responses needed before a planned release is accepted | `3` |
| `APP_URL` | Your website address, used in password reset emails | — |
| `BREVO_API_KEY` and `MAIL_FROM` | Needed only for password reset emails | — |

## Step 5: Start the backend

Open a **first terminal** in the `driftwatch` folder:

```powershell
npm run dev -w server
```

**What you should see:**

```
MongoDB connected
Server running on 5000
```

Leave this terminal running. Do not close it.

## Step 6: Start the dashboard

Open a **second terminal**, in the same folder:

```powershell
npm run dev -w client
```

**What you should see:** a line with `Local: http://localhost:5173/`.

## Step 7: Create your account

1. Open http://localhost:5173 in your browser.
2. Click **Log in**, then **Create an account**.
3. Enter an email and a password of **at least 8 characters**, then click **Register**.

You are now inside the dashboard.

## Step 8: Create a project and copy its key

1. In the sidebar, click **Setup and API keys**.
2. Type a project name, such as `payments-api`, and click **Create**.
3. A yellow box shows a key that starts with `dw_`. **Copy it now.** It is shown only once.

Your key belongs to the **Production** environment. That is the default, and it is what the demo uses.

## Step 9: Start the demo API

Create a file called `.env` inside the **`demo-api`** folder:

```
DRIFTWATCH_URL=http://localhost:5000/api/ingest/events
DRIFTWATCH_API_KEY=paste-your-dw_-key-here
```

Open a **third terminal** in the `driftwatch` folder:

```powershell
npm run dev -w demo-api
```

**What you should see:** `Demo API running on 4000`.

## Checklist

- [ ] `node -v` shows version 22
- [ ] Terminal 1 shows `MongoDB connected` and `Server running on 5000`
- [ ] Terminal 2 shows `Local: http://localhost:5173/`
- [ ] Terminal 3 shows `Demo API running on 4000`
- [ ] You can log in at http://localhost:5173
- [ ] A project exists and you saved its key in `demo-api/.env`

If all six are ticked, go to [3. First demo](03-first-demo.md).
