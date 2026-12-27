const inferSchema = require("./src/infer");
const { compareSchemas } = require("./src/compare");
const { classifyChanges } = require("./src/classify");
const { fingerprintSchema } = require("./src/fingerprint");

module.exports = {
  inferSchema,
  compareSchemas,
  classifyChanges,
  fingerprintSchema,
};
