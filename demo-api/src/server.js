const express = require("express");

const app = express();

const productRoutes = require("./routes/productRoutes");

app.use(express.json());

app.use("/api/products", productRoutes);

const PORT = 4000;

app.listen(PORT, () => {
  console.log(`Demo API running on ${PORT}`);
});