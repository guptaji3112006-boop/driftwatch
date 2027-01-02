# 10. Glossary

**Alert.** A record that a response's shape changed from the approved version. Alerts are grouped by route and change.

**Approved version.** The shape DriftWatch compares new responses with. It changes only when you accept an alert, or when a planned release is accepted.

**API.** A program other programs use over the network, such as `GET /api/products`.

**Breaking change.** A change that can make an existing app fail, such as a removed field or a changed type.

**Dashboard.** The web page (React) where you see alerts, routes and keys.

**Environment.** A separate copy of your project's data: Development, Staging or Production.

**Express.** A Node.js library that answers web requests with routes and middleware.

**Endpoint.** Another word for a route.

**Middleware.** A function that runs on every request before your routes, such as the DriftWatch SDK.

**MongoDB.** A database that stores data as documents (similar to JSON). Atlas is MongoDB's hosted service.

**MERN.** MongoDB, Express, React and Node.js, the four technologies DriftWatch uses.

**Node.js.** A way to run JavaScript outside the browser.

**npm.** The package manager that installs project dependencies.

**Observed shape.** The structure of a response that DriftWatch just saw.

**Package.** A reusable piece of code installed with npm. DriftWatch's SDK is `@nonchalant/driftwatch-express`.

**Project.** A group of routes you monitor, with its own keys and data.

**React.** A library for building the user interface in the browser.

**Release.** A named version of your app, such as `v2`, that can declare planned changes.

**Route.** An address an API answers, with a method such as `GET` or `POST`.

**SDK.** Software development kit: the small package your app installs to talk to DriftWatch.

**Schema.** A description of a response's structure: field names, types and nesting.

**Severity.** How serious a change is: breaking, non-breaking or warning.

**Shape.** Another word for schema, in DriftWatch's docs.

**Status (alert).** Open, accepted, rejected or superseded.

**Token.** A login proof the browser keeps after you log in. It expires after a day.

**Unused endpoint.** A route with no calls for the chosen number of days (30 by default).

**.env file.** A private settings file that is never uploaded to GitHub.
