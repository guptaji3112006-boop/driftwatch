const ENVIRONMENTS = ["development", "staging", "production"];

// Where each environment's hashed API key is stored on a project.
// The original keyHash stays as the Production key
const KEY_FIELDS = {
  development: "developmentKeyHash",
  staging: "stagingKeyHash",
  production: "keyHash",
};

// Schema field shared by the models that store monitoring data
const environmentField = { type: String, enum: ENVIRONMENTS, default: "production", required: true };

module.exports = { ENVIRONMENTS, KEY_FIELDS, environmentField };
