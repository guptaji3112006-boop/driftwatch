const inferSchema = require("./src/infer");
const { compareSchemas } = require("./src/compare");
const { classifyChanges } = require("./src/classify");
const { fingerprintSchema } = require("./src/fingerprint");

const { learn } = require("./src/learn");

const { diffSchemas } = require("./src/diff");
const { approveSchema } = require("./src/approve");

module.exports = {
  diffSchemas,
  approveSchema,
  learn,
  inferSchema,
  compareSchemas,
  classifyChanges,
  fingerprintSchema,
};