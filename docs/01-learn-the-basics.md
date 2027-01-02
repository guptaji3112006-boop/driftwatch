# 1. Learn the basics

You do not need to know these to read the rest of the docs, but each term appears later, so here is a short explanation.

## The words

**Terminal.** A text window where you type commands. On Windows, open VS Code and press `` Ctrl + ` `` to open one. Commands are typed after a prompt, such as `PS C:\Users\you\driftwatch>`.

**Node.js.** Lets you run JavaScript outside a web browser, on your computer or a server. Check that it is installed:

```powershell
node -v
```

You should see `v22.something`. If you don't, install the **LTS 22** version from https://nodejs.org.

**npm.** The tool that installs packages (ready-made code written by other people). Running `npm install` reads a file called `package.json` and downloads everything the project needs.

**package.json.** A list of the packages a project uses, and its commands (scripts).

**.env file.** A plain text file of settings, such as a database address or a secret password, kept out of the code. Each line looks like this:

```
PORT=5000
```

Never put a `.env` file on GitHub. DriftWatch's `.gitignore` already blocks it.

**JSON.** The text format APIs send back. Example:

```json
{ "id": 1, "name": "Laptop", "price": 499 }
```

**API.** A program that other programs talk to over the internet. Example: your shop's website asks `GET /api/products` and gets JSON back.

**Route.** One address an API answers, such as `GET /api/products`. The word before it is the method (`GET` reads, `POST` sends).

## The MERN stack

MERN is a set of four technologies that together make a full web app. DriftWatch uses all four.

| Letter | Technology | Job in DriftWatch |
|---|---|---|
| **M** | **MongoDB** | Stores everything: users, projects, schemas, alerts |
| **E** | **Express** | The server: answers requests like `POST /api/auth/login` |
| **R** | **React** | The dashboard you see in the browser |
| **N** | **Node.js** | Runs Express, and runs the tools that build React |

Think of it as a restaurant:

- **React** is the menu and the dining room: what you see and click.
- **Express** is the waiter: takes your request to the kitchen and brings back an answer.
- **MongoDB** is the kitchen's storage: it keeps everything for later.
- **Node.js** is the building and its electricity: it runs the other three.

## How DriftWatch works, in one picture

```
Your Express API  --(sends only the shape)-->  DriftWatch server  -->  MongoDB
(with the SDK)                                       |
                                                     v
                                          Dashboard in your browser (React)
```

1. Your API returns a response, such as `{ "price": 499 }`.
2. The **SDK** (a small add-on for Express) looks at the *shape*: "price is a number". It never sends the value `499`.
3. The **server** remembers the first shape as the **approved version**.
4. When a later response has a different shape, for example `"price": "499"`, the server raises an **alert**.
5. You review the alert on the **dashboard**, and accept or reject it.

## Why an alert does not appear on the first call

The first response for each route is saved as the starting point, called the **approved version**. Nothing can be compared with it yet, so there is no alert. Every later response is compared with that version. This is the most important idea in the project.
