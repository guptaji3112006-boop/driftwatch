const inferSchema = require("./src/infer");
const { compareSchemas } = require("./src/compare");
const { classifyChanges } = require("./src/classify");
const { fingerprintSchema } = require("./src/fingerprint");

const { learn } = require("./src/learn");

module.exports = {
  learn,
  inferSchema,
  compareSchemas,
  classifyChanges,
  fingerprintSchema,
};