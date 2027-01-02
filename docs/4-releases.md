# Planned changes (releases)

Sometimes a breaking change is intended, such as changing `id` from a number to text. Without help, DriftWatch alerts on every response until you accept it.

A **release** lets you declare the change in advance. When your app runs that release and the responses match your declaration, DriftWatch accepts the change for you.

## When to use it

Use a release when you know exactly what will change and when you will deploy it. For small changes you can simply accept the alert on the dashboard.

## The rules

A change is accepted automatically only when **all** of these are true:

1. You declared the **exact** change before the deploy.
2. Your app sends the same release name, set with `release` in the package options.
3. At least **3** responses show the change.
4. If you chose confirmation (below), your deploy process has confirmed the deploy.

A release name alone approves nothing. Any change you did not declare still raises an alert.

## Step 1: Write the plan

Create a file called `drift.json`:

```json
{
  "release": "v2",
  "environment": "production",
  "changes": [
    { "endpoint": "GET /api/products/", "path": "$[].price", "from": "number", "to": "string" }
  ]
}
```

| Field | Meaning |
|---|---|
| `release` | A name for this release, such as `v2`. Letters, numbers, dots and dashes only |
| `environment` | `development`, `staging` or `production` |
| `endpoint` | The route and method, exactly as on the dashboard |
| `path` | The field, exactly as on the dashboard, such as `$[].price` |
| `from` and `to` | The old and new types |

## Step 2: Create a release key

In DriftWatch, open **Setup and API keys** and click **New release key**. Copy it. Keep it out of your app.

## Step 3: Register the plan

In PowerShell, in the folder with `drift.json`:

```powershell
$headers = @{ "x-api-key" = "paste-your-release-key"; "Content-Type" = "application/json" }
Invoke-RestMethod -Method Post -Uri "https://driftwatch-gcjr.onrender.com/api/releases" -Headers $headers -InFile drift.json
```

**What you should see:** the release name and the number of changes. If you get an error, see [Troubleshooting](6-troubleshooting.md).

On macOS or Linux, use `curl`:

```bash
curl -X POST https://driftwatch-gcjr.onrender.com/api/releases \
  -H "x-api-key: paste-your-release-key" \
  -H "Content-Type: application/json" \
  -d @drift.json
```

## Step 4: Deploy with the release name

Set the release name in your app's settings, then deploy:

```
DRIFTWATCH_RELEASE=v2
```

Make sure the package receives it: `release: process.env.DRIFTWATCH_RELEASE`.

## Step 5: Watch the dashboard

After three matching responses, the alert is accepted automatically. Its version history shows `release v2`.

## Optional: wait for your deploy to be confirmed

When you register, you can add `"confirm": true` to `drift.json`. Then the change is accepted only after your deploy process reports the deploy:

```
POST https://driftwatch-gcjr.onrender.com/api/releases/deployed
x-api-key: your-release-key
Content-Type: application/json

{ "release": "v2", "environment": "production" }
```

Call this from your deploy pipeline, after the new version is live.

## Things to know

- Declare changes **exactly**. If the release also changes a field you did not declare, nothing is accepted.
- A change you **rejected** stays rejected, even if a later release declares it.
- Keep release keys and API keys apart. Anyone with the release key can approve changes.
