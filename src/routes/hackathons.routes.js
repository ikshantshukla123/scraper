const express = require("express");
const Hackathon = require("../models/Hackathon");

const router = express.Router();

router.get("/", async (req, res) => {
  const data = await Hackathon.find().sort({ createdAt: -1 });
  res.json(data);
});

module.exports = router;
