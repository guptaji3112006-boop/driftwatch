function createTransport({ endpoint, apiKey, onError } = {}) {
  async function send(event) {
    if (!endpoint) return;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey || "" },
        body: JSON.stringify(event),
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw new Error(`DriftWatch replied ${res.status}`);
    } catch (error) {
      if (onError) onError(error);
    }
  }
  return { send };
}

module.exports = { createTransport };