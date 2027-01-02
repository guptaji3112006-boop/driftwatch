# DriftWatch documentation

DriftWatch watches the shape of your API's JSON responses. When a response changes in a way that could break your frontend or other apps, DriftWatch shows you an alert, so you can decide what to do before users notice.

It works in three steps:

1. Install a small package in your Express API.
2. Your API sends only the **shape** of its responses to DriftWatch, never the values.
3. You review alerts on the dashboard and accept the changes you meant to make.

## Start here

| Guide | Read it when |
|---|---|
| [Get started](1-get-started.md) | You are new: sign up, connect your app and see your first alert in about 10 minutes |
| [Connect your app](2-connect-your-app.md) | You want every option of the package, and what is and isn't sent |
| [Dashboard guide](3-dashboard.md) | You want to know what each page and button does |
| [Planned changes (releases)](4-releases.md) | You are about to make a breaking change on purpose |
| [API reference](5-api-reference.md) | You are building your own integration |
| [Troubleshooting](6-troubleshooting.md) | Something is not working |
| [Glossary](7-glossary.md) | A word on the dashboard confuses you |

## What you need

- An Express API (version 5) that returns JSON
- Node.js 22 or newer on the machine that runs your API
- A DriftWatch account

## Good to know

- **Free beta.** The service may be slow at times, and you should not rely on it as your only safety check.
- **No values are stored.** Field names and types are stored. Your data values stay in your app.
- **Your API is never slowed down.** The package sends data in the background.
