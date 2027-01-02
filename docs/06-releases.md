# 6. Planned changes (releases)

Sometimes you *want* to change an API, for example to change `id` from a number to text. Without help, that raises an alert every time. A **release declaration** tells DriftWatch what you plan to change, so the matching alert is accepted automatically.

## The rules

A planned change is accepted only when **all** of these are true:

1. You declared the exact change before the release.
2. Your app sends the same release name, set as `release` in the middleware.
3. At least **3** responses (`RELEASE_MIN_SAMPLES`) show the change.
4. If you chose confirmation (see below), your deployment tool has confirmed the deploy.

Anything that does not match exactly still raises a normal alert. A release name alone approves nothing.

## Step 1: Write the plan

Create `drift.json`:

```json
{
  "release": "v2",
  "environment": "production",
  "changes": [
    { "endpoint": "GET /api/products/", "path": "$[].price", "from": "number", "to": "string" }
  ]
}
```

The fields:

- `release`: a name for this release, such as `v2`. Letters, numbers, dots and dashes only.
- `environment`: `development`, `staging` or `production`.
- `endpoint`: the route, with its method, exactly as it appears on the dashboard.
- `path`: the field, exactly as it appears on the dashboard, such as `$[].price`.
- `from` and `to`: the old and new types.

## Step 2: Create a release key

On the dashboard, open **Setup and API keys** and click **New release key**. Copy it.

## Step 3: Register the plan

In PowerShell, inside the `driftwatch` folder:

```powershell
$env:DRIFTWATCH_SERVER="http://localhost:5000"
$env:DRIFTWATCH_RELEASE_KEY="paste-your-release-key"
node scripts/register-release.js drift.json
```

**What you should see:** `201` followed by the release name. For a live site, use your site's address as `DRIFTWATCH_SERVER`.

## Step 4: Tell your app the release name

In `demo-api/.env`, add:

```
DRIFTWATCH_RELEASE=v2
```

Restart the demo API.

## Step 5: Make the planned change

Change every `price` to text in your demo products, then call the API at least three times, for example:

```powershell
curl.exe http://localhost:4000/api/products
curl.exe http://localhost:4000/api/products
curl.exe http://localhost:4000/api/products
```

**What you should see:** the alert is accepted automatically, and its version history shows `release v2`.

## Confirmation (optional, stricter)

When you register, you can add `"confirm": true` to the JSON. Then acceptance also waits for your deployment tool to report the deploy:

```
POST /api/releases/deployed
x-api-key: your-release-key
{ "release": "v2", "environment": "production" }
```

Put that call in your deployment pipeline, after the new version is live. Without it, a confirmed release will not auto-accept.

## Things to know

- Declare changes **exactly**. If you also change the field `name` in the same release and did not declare it, nothing is accepted.
- A change you **rejected** stays rejected, even if a release declares it later.
- Release keys and app keys are different. If your app holds the release key, anyone with it can approve changes.
