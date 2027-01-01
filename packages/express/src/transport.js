const { randomUUID } = require("node:crypto");

// Waits between attempts, long enough for a sleeping free server to wake
const RETRY_DELAYS = [1000, 5000, 15000, 30000, 60000];
const PARALLEL = 4;

// Queues events and sends them in the background. The customer's API never waits
function createTransport({
  endpoint,
  apiKey,
  onError,
  retryDelays = RETRY_DELAYS,
  timeoutMs = 10000,
  maxQueue = 500,
  maxBytes = 5 * 1024 * 1024,
} = {}) {
  const queue = [];
  let bytes = 0;
  let active = 0;
  let paused = false;
  let timer;
  const counts = { sent: 0, failed: 0, dropped: 0, lastSuccessAt: null, lastError: null };

  const report = (error) => {
    counts.lastError = error.message;
    try {
      if (onError) onError(error);
    } catch {
      // A faulty onError must not stop the queue
    }
  };

  // Keeps memory bounded: the oldest events are dropped first
  function trim() {
    while (queue.length > maxQueue || bytes > maxBytes) {
      bytes -= queue.shift().body.length;
      counts.dropped += 1;
      report(new Error("DriftWatch queue is full, so an old event was dropped"));
    }
  }

  async function deliver(item) {
    try {
      const res = await fetch(item.url, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-api-key": apiKey || "" },
        body: item.body,
        signal: AbortSignal.timeout(timeoutMs),
      });
      await res.arrayBuffer(); // frees the connection
      if (res.ok) {
        counts.sent += 1;
        counts.lastSuccessAt = new Date().toISOString();
        return;
      }

      const error = new Error(`DriftWatch replied ${res.status}`);
      // A wrong key or bad event will not succeed later
      error.permanent = res.status < 500 && res.status !== 429;
      throw error;
    } catch (error) {
      const delay = retryDelays[item.attempts];
      counts.lastError = error.message;
      if (error.permanent || delay === undefined) {
        counts.failed += 1;
        return report(error);
      }

      item.attempts += 1;
      queue.unshift(item);
      bytes += item.body.length;
      trim();
      pause(delay);
    }
  }

  function pause(delay) {
    if (paused) return;
    paused = true;
    timer = setTimeout(resume, delay);
    timer.unref(); // never keeps the app running by itself
  }

  function resume() {
    clearTimeout(timer);
    paused = false;
    run();
  }

  function run() {
    while (!paused && active < PARALLEL && queue.length) {
      const item = queue.shift();
      bytes -= item.body.length;
      active += 1;
      deliver(item).finally(() => {
        active -= 1;
        run();
      });
    }
  }

  function send(data, url = endpoint) {
    if (!url) return;
    // The same ID on every retry lets the server ignore repeats
    const body = JSON.stringify({ ...data, eventId: randomUUID() });
    queue.push({ url, body, attempts: 0 });
    bytes += body.length;
    trim();
    run();
  }

  const stats = () => ({ ...counts, queued: queue.length, sending: active });

  // Call before your app exits. Resolves true if nothing is left to send
  function flush(limitMs = 5000) {
    const deadline = Date.now() + limitMs;
    resume(); // retry now instead of waiting
    return new Promise((resolve) => {
      const check = () => {
        const empty = !queue.length && !active;
        if (empty || Date.now() >= deadline) return resolve(empty);
        setTimeout(check, 20);
      };
      check();
    });
  }

  return { send, flush, stats };
}

module.exports = { createTransport };
