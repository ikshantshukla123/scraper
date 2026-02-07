require("dotenv").config();
const express = require("express");
const connectDB = require("./db");
const startScheduler = require("./scheduler");

const hackathonRoutes = require("./routes/hackathons.routes");

const app = express();

connectDB();

const runScrapeJob = require("./jobs/job.scrape");





startScheduler();

router.get("/", async (req, res) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;

  const data = await Hackathon.find()
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json(data);
});



app.use("/api/hackathons", hackathonRoutes);

app.get("/api/run-scraper", async (req, res) => {
  await runScrapeJob();
  res.send("Scraper executed");
});

app.listen(4000, () => {
  console.log("Server running on port 4000");
});
