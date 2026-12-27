const { observeRequest } = require("./observer");
const { createTransport } = require("./transport");

function driftwatchMiddleware(options = {}) {
  const transport = createTransport(options);

  return (req, res, next) => {
    observeRequest(req, res, { onEvent: transport.send });
    next();
  };
}

module.exports = { driftwatchMiddleware };