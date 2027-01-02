# Glossary

**Accepted.** You approved a changed shape. It became the new approved version.

**Alert.** A record that a response's shape changed from the approved version. Alerts are grouped by route and change.

**API.** A set of web addresses a program can call. Your Express app is an API, and so is DriftWatch.

**API key.** A secret key, starting with `dw_`, that lets your app send data for one project and environment.

**Approved version.** The shape DriftWatch compares new responses against. It changes only when you accept an alert or a planned release is accepted.

**Breaking change.** A change that can make an existing app fail, such as a removed field or a changed type.

**Endpoint.** Another word for a route.

**Environment.** A separate set of data: Development, Staging or Production.

**Non-breaking change.** A change that existing apps can ignore, such as a new field.

**Open.** An alert you have not decided on yet.

**Project.** One API you monitor, with its own keys, routes and alerts.

**Rejected.** You kept the old shape. The alert is closed.

**Release.** A named version of your app, such as `v2`, that can declare planned changes.

**Route.** An address your API answers, such as `GET /api/products`.

**Schema.** The structure of a response: its field names, types and nesting.

**SDK.** The small package you install in your app. DriftWatch's SDK is `@nonchalant/driftwatch-express`.

**Shape.** Another word for schema, as used in this guide.

**Superseded.** Replaced by a newer approved version, so the alert no longer applies.

**Token.** A login proof that lasts one day. Your browser keeps it for you.

**Unused.** A route that has not been called for 30 days (the default).

**Warning.** A change worth checking, such as a field that can now be `null`.
