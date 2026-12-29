// Numbers, UUIDs and MongoDB IDs
const ID_SEGMENT = /^(\d+|[0-9a-f]{24}|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

// Call while the route is matched. Express puts real values in req.baseUrl,
// so ID-like parts are replaced. Use normalizePath for other kinds of values.
function routePath(req, normalizePath) {
  const base = (req.baseUrl || "")
    .split("/")
    .map((part) => (ID_SEGMENT.test(part) ? ":id" : part))
    .join("/");

  const path = `${base}${[].concat(req.route.path).join("|")}`;
  return normalizePath ? normalizePath(path) : path;
}

module.exports = { routePath };
