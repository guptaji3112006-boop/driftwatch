/**
 * Sends captured schema/usage observations to the DriftWatch ingestion endpoint.
 */
function createTransport(options = {}) {
  const { endpoint, apiKey, onError } = options;

  async function send(event) {
    if (!endpoint) {
      return;
    }

    const headers = { 'Content-Type': 'application/json' };
    if (apiKey) {
      headers['x-api-key'] = apiKey;
    }

    try {
      await fetch(endpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(event),
      });
    } catch (error) {
      if (typeof onError === 'function') {
        onError(error, event);
      }
    }
  }

  return { send };
}

module.exports = { createTransport };
