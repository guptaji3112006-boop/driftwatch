# 3. First demo: see a real alert

You need the three terminals from [Setup](02-setup.md) running: backend (5000), dashboard (5173) and demo API (4000).

## Demo data: copy this into the demo file

Open `demo-api/src/routes/productRoutes.js` and replace the `products` list near the top with:

```js
const products = [
  { id: 1, name: "Laptop", price: 499 },
  { id: 2, name: "Mobile", price: 789 },
  { id: 3, name: "Television", price: 999 },
];
```

Keep the rest of the file as it is. Save the file. The demo API restarts by itself.

## Step 1: Save the starting shape

Open a **fourth** terminal in the `driftwatch` folder and run:

```powershell
curl.exe http://localhost:4000/api/products
```

**What you should see:** the three products as JSON.

This was the **first response**, so DriftWatch saved it as the approved version. No alert is expected.

## Step 2: Make a breaking change

Replace the `products` list with all prices as **text** (note the quote marks):

```js
const products = [
  { id: 1, name: "Laptop", price: "499" },
  { id: 2, name: "Mobile", price: "789" },
  { id: 3, name: "Television", price: "999" },
];
```

Save, and wait until the demo API terminal shows `Demo API running on 4000` again.

## Step 3: Call the API again

```powershell
curl.exe http://localhost:4000/api/products
```

## Step 4: Look at the dashboard

1. Open http://localhost:5173.
2. At the top, check that the **project** is `payments-api` and the **environment** is **Production**.
3. Click **Overview**.

**What you should see:**

- **Open alerts: 1**
- **Open breaking changes: 1**
- A card titled `GET /api/products/` with a red **breaking** label on `$[].price` and the words `type changed: number → string`.

The path `$[].price` means *the `price` field of each item in the list*. `[]` stands for "each item in a list".

## Step 5: Review the alert

On the alert card:

- **Show schema comparison** shows the approved and new schemas side by side. Green means added, red means removed, amber means changed.
- **Version history** lists each approved version.
- **Accept as new version** makes the new shape the approved one. Future responses like this one stop alerting.
- **Reject** keeps the old approved version. The alert is closed, and if the same change happens again, its count goes up.

Click **Accept as new version**. The status changes to **accepted**.

## Step 6: Add a new field

Keep the prices as text, and add a `stock` field to each product:

```js
const products = [
  { id: 1, name: "Laptop", price: "499", stock: 12 },
  { id: 2, name: "Mobile", price: "789", stock: 4 },
  { id: 3, name: "Television", price: "999", stock: 0 },
];
```

Save, then call the API once.

**What you should see:** a **non-breaking** alert, with the words `new field was added` on `$[].stock`. Adding a field does not break existing apps.

## Step 7: Remove a field from one item

Remove `name` from the Mobile product only:

```js
  { id: 2, price: "789", stock: 4 },
```

Save, then call the API once.

**What you should see:** a **breaking** alert, `field was removed` on `$[].name`. Because `name` is now missing from some items, DriftWatch treats it as breaking.

## What to remember

- The first response is always the starting point, with no alert.
- Alerts are grouped. Seeing the same change ten times shows one alert with a count.
- If no alert appears, check that the **project** and **environment** on the dashboard match the key in `demo-api/.env`. See [Troubleshooting](09-troubleshooting.md).
