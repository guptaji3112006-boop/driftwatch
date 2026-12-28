// Reports every call to a matched route, including failed ones
function trackUsage(req, res, { onHit }) {
  let route;
  let path;

  // Express restores req.baseUrl after errors, so save the path at match time
  Object.defineProperty(req, "route", {
    configurable: true,
    enumerable: true,
    get: () => route,
    set: (value) => {
      route = value;
      if (value) path = `${req.baseUrl}${value.path}`;
    },
  });

  res.on("finish", () => {
    if (!path) return;
    Promise.resolve(onHit({ method: req.method, path, statusCode: res.statusCode })).catch(() => {});
  });
}

module.exports = { trackUsage };