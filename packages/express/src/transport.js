function createTransport({ endpoint, apiKey, onError } = {}) {
  async function send(data, url = endpoint) {
    if (!url) return;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey || "" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(3000),
      });
      console.log("DriftWatch reply:", url, res.status, await res.clone().text());
      if (!res.ok) throw new Error(`DriftWatch replied ${res.status}`);
    } catch (error) {
      if (onError) onError(error);
    }
  }
  return { send };
}

module.exports = { createTransport };