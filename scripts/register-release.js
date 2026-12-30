// Usage: node scripts/register-release.js drift.json
// Needs DRIFTWATCH_SERVER and DRIFTWATCH_RELEASE_KEY environment variables
const fs = require("fs");

async function main() {
  const file = process.argv[2] || "drift.json";
  const { DRIFTWATCH_SERVER, DRIFTWATCH_RELEASE_KEY } = process.env;
  if (!DRIFTWATCH_SERVER || !DRIFTWATCH_RELEASE_KEY) {
    throw new Error("Set DRIFTWATCH_SERVER and DRIFTWATCH_RELEASE_KEY first");
  }

  const res = await fetch(`${DRIFTWATCH_SERVER.replace(/\/$/, "")}/api/releases`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": DRIFTWATCH_RELEASE_KEY },
    // Windows editors may add an invisible mark at the start of the file
    body: fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""),
  });
  console.log(res.status, await res.text());
  if (!res.ok) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
