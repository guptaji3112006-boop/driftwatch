const DriftEvent = require("../models/DriftEvent");
const Release = require("../models/Release");
const { isDeclared } = require("./releaseRules");
const { acceptAlert } = require("./reviewAlert");

// How many responses from the release must show a change before it is trusted
const minSamples = () => Number(process.env.RELEASE_MIN_SAMPLES) || 3;

// MongoDB field names cannot contain dots
const countField = (release) => `releaseHits.${release.replaceAll(".", "%2E")}`;

// Accepts the alert only if the declaration, the evidence and the deploy signal agree
async function tryAccept(plan, alert) {
  const seen = alert.releaseHits?.[plan.name.replaceAll(".", "%2E")] || 0;
  if (seen < minSamples()) return false;
  if (plan.requireDeploy && !plan.deployedAt) return false;
  if (!isDeclared(plan, alert.method, alert.path, alert.changes)) return false;
  // A change someone already rejected stays rejected
  const result = await acceptAlert(alert._id, alert.projectId, plan.name);
  return Boolean(result?.version);
}

// Called for each response that differs: counts it for its release
async function observeRelease(identity, projectId, environment, release) {
  const plan = await Release.findOne({ projectId, environment, name: release });
  if (!plan) return false;
  const alert = await DriftEvent.findOneAndUpdate(
    { ...identity, status: "open" },
    { $inc: { [countField(release)]: 1 } },
    { returnDocument: "after" }
  );
  return alert ? tryAccept(plan, alert) : false;
}

// Called by CI after a successful deployment
async function verifyDeployment(projectId, environment, release) {
  const plan = await Release.findOneAndUpdate(
    { projectId, environment, name: release },
    { deployedAt: new Date() },
    { returnDocument: "after" }
  );
  if (!plan) return null;
  const waiting = await DriftEvent.find({
    projectId,
    environment,
    status: "open",
    [countField(release)]: { $gte: minSamples() },
  });
  let accepted = 0;
  for (const alert of waiting) if (await tryAccept(plan, alert)) accepted += 1;
  return { accepted };
}

module.exports = { observeRelease, verifyDeployment };
