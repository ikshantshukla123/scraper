// src/routes/admin.routes.js
const express = require('express');
const router = express.Router();
const scrapeQueue = require('../queues/scrape.queue');
const detailQueue = require('../queues/detail.queue');

// Admin dashboard (protected in production)
router.get('/dashboard', async (req, res) => {
  const [scrapeJobs, detailJobs] = await Promise.all([
    scrapeQueue.getJobCounts(),
    detailQueue.getJobCounts()
  ]);
  
  res.json({
    timestamp: new Date().toISOString(),
    queues: {
      scrape: scrapeJobs,
      detail: detailJobs
    },
    nextScrape: '8 AM & 8 PM daily',
    nextDetailsUpdate: '10 AM daily'
  });
});

module.exports = router;