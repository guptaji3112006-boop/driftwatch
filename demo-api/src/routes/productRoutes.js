const express = require("express");

const router = express.Router();

const products = [
  {
    id: 1,
    name: "Laptop",
    price: 499,
  },
  {
    id: 2,
    name: "Mobile",
    price: 789,
  },{
    college:"bpit",
    year:2,
    name:"ratnesh",
    age:78,
  },{
    id:4,
    college:"bpit",
    age:23
  }
];

router.get("/", (req, res) => {
  res.json(products);
});

router.get("/:id", (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));

  if (!product) {
    return res.status(404).json({
      message: "Product not found",
    });
  }

  res.json(product);
});

module.exports = router;
