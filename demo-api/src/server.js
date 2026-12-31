require("dotenv").config();
const express = require("express");
const { driftwatchMiddleware } = require("@nonchalant/driftwatch-express");
const productRoutes = require("./routes/productRoutes");

const app = express();

app.use(express.json());
app.use(
  driftwatchMiddleware({
    endpoint: process.env.DRIFTWATCH_URL,
    apiKey: process.env.DRIFTWATCH_API_KEY,
    release: process.env.DRIFTWATCH_RELEASE,
    onError: (error) => console.error("DriftWatch:", error.message),
  })
);
app.use("/api/products", productRoutes);

const PORT = 4000;

app.listen(PORT, () => {
  console.log(`Demo API running on ${PORT}`);
});