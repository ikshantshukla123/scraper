// src/server.js
require("dotenv").config();
const express = require("express");
const connectDB = require("./db");
const startScheduler = require("./scheduler");
const adminRoutes = require('./routes/admin.routes');
// Import workers (they auto-start)
require("./workers/scrape.worker");
require("./workers/detail.worker");

const hackathonRoutes = require("./routes/hackathons.routes");
const scrapeQueue = require("./queues/scrape.queue");

const app = express();

// Connect to database
connectDB();

// Start the scheduler (for automatic scraping)
startScheduler();

// Middleware
app.use(express.json());

// API Routes
app.use("/api/hackathons", hackathonRoutes);
app.use('/api/admin', adminRoutes);
// API to manually trigger scraping
app.post("/api/scrape/trigger", async (req, res) => {
  try {
    await scrapeQueue.add("manual-trigger", { userId: req.body.userId });
    res.json({ 
      success: true, 
      message: "Scrape job queued",
      scheduled: {
        nextScrape: "8 AM & 8 PM daily",
        nextDetailsUpdate: "10 AM daily"
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "healthy",
    timestamp: new Date().toISOString(),
    services: {
      mongodb: "connected", // You should add actual check
      redis: "connected",   // You should add actual check
      scheduler: "running"
    }
  });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`⏰ Scheduler running - Next scrape: 8 AM & 8 PM daily`);
});