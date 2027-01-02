# DriftWatch documentation

DriftWatch tells you when the shape of your API's JSON responses changes, before your frontend breaks.

If you are new to programming, start with **1. Learn the basics**, then follow **2. Set up** and **3. First demo** in order. Each step says what you should see, so you know you are on track.

| Read this | When |
|---|---|
| [1. Learn the basics](01-learn-the-basics.md) | You don't know Node, Express, React, MongoDB or the terminal yet |
| [2. Set up on your computer](02-setup.md) | You want DriftWatch running locally |
| [3. First demo](03-first-demo.md) | You want to see a real alert in 10 minutes |
| [4. Add DriftWatch to your own app](04-add-to-your-app.md) | You have an Express API and want to monitor it |
| [5. Dashboard guide](05-dashboard-guide.md) | You want to know what every page and button does |
| [6. Planned changes (releases)](06-releases.md) | You plan a breaking change and want it accepted automatically |
| [7. API reference](07-api-reference.md) | You are building an integration |
| [8. Deploy online](08-deploy.md) | You want a live website |
| [9. Troubleshooting](09-troubleshooting.md) | Something is broken |
| [10. Glossary](10-glossary.md) | A word confuses you |

## What you need

- A computer with Windows, macOS or Linux
- **Node.js 22** (the project says `"node": "22.x"`)
- A free **MongoDB Atlas** account (the database)
- A code editor, such as **VS Code**
- A **Git** account, if you want to download the code from GitHub

## Three rules that save hours

1. **Type file names exactly.** `Usage.js` and `usage.js` are different files on a server, even if Windows treats them as the same.
2. **Each terminal runs one thing.** You will use three terminals: the backend, the frontend and the demo API.
3. **After changing a `.env` file, restart that terminal.** `.env` files are read only when a program starts.
