# Get started

This guide takes about 10 minutes. You will create an account, connect an Express API and see your first alert.

## Step 1: Create your account

1. Open **https://driftwatch-gcjr.onrender.com**.
2. Click **Sign up**.
3. Enter your email and a password of at least 8 characters, then click **Register**.

You are now inside the dashboard.

## Step 2: Create a project

A **project** is one API you want to watch, such as `payments-api`.

1. In the sidebar, click **Setup and API keys**.
2. Type the project name and click **Create**.
3. A yellow box shows your **key**. It starts with `dw_`.

**Copy the key now.** It is shown only once. If you lose it, you can create a new one later, but the old key then stops working.

The first key belongs to the **Production** environment. You can add Development and Staging keys later (see [Connect your app](2-connect-your-app.md#environments)).

## Step 3: Install the package

In your API's project folder, run:

```powershell
npm install @nonchalant/driftwatch-express dotenv
```

Your API must use **Express 5**. Check with `npm ls express`.

## Step 4: Add your settings

Create a file named `.env` in your API's folder:

```
DRIFTWATCH_URL=https://driftwatch-gcjr.onrender.com/api/ingest/events
DRIFTWATCH_API_KEY=paste-your-dw_-key-here
```

Keep this file private. Do not put it on GitHub.

## Step 5: Connect the package

Add these lines to your app. The middleware must come **before your routes**:

```js
require("dotenv").config();
const express = require("express");
const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");

const app = express();
app.use(express.json());

app.use(
  driftwatchMiddleware({
    endpoint: process.env.DRIFTWATCH_URL,
    apiKey: process.env.DRIFTWATCH_API_KEY,
  })
);

// Your routes go here, for example:
app.get("/api/products", (req, res) => {
  res.json([{ id: 1, name: "Laptop", price: 499 }]);
});

app.listen(4000, () => console.log("API running on http://localhost:4000"));
```

Start your app, then open `http://localhost:4000/api/products` in your browser.

**What you should see:** the JSON list. **No alert yet.** This response was saved as your **approved version**, the shape DriftWatch compares every later response with.

## Step 6: See your first alert

Now make a change that breaks things. In your code, change the price to text:

```js
  res.json([{ id: 1, name: "Laptop", price: "499" }]);
```

Save, restart your app, and open `http://localhost:4000/api/products` again.

Then open the dashboard, select your project, and click **Overview**.

**What you should see:**

- **Open alerts: 1**
- **Open breaking changes: 1**
- A card for `GET /api/products/` with a red **breaking** label on `$[].price` and the words `type changed: number → string`.

`$[].price` means *the `price` field of each item in the list*.

## Step 7: Decide what to do

On the alert, you have three choices:

| Choice | Use it when |
|---|---|
| **Accept as new version** | You meant to make this change. Future responses like it stop alerting. |
| **Reject** | The change is a mistake. Fix your code. The alert stays closed. |
| **Show schema comparison** | You want to see exactly what changed, side by side. |

If you accept, change the price back to a number and call the route again. You will see an alert for the reverse change, because that is now a change from the approved version.

## Next steps

- Add the package to your other environments, such as staging and production: [Connect your app](2-connect-your-app.md).
- Learn what each dashboard page shows: [Dashboard guide](3-dashboard.md).
- Plan a breaking change in advance, so it is accepted automatically: [Planned changes](4-releases.md).
