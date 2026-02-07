// src/scheduler.js - UPDATED VERSION
const cron = require("node-cron");
const scrapeQueue = require("./queues/scrape.queue");
const detailQueue = require("./queues/detail.queue");

function startScheduler() {
  console.log('⏰ Scheduler starting...');
  
  // OPTION 1: Run at specific times (e.g., 8 AM and 8 PM)
  cron.schedule("0 8,20 * * *", async () => {
    console.log('🕗 [8AM/8PM] Starting scheduled scrape...');
    await scrapeQueue.add("full-scrape", {}, {
      priority: 1,
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 }
    });
  });
  
  // OPTION 2: Run every 12 hours
  cron.schedule("0 */12 * * *", async () => {
    console.log('⏱️  [Every 12 hours] Starting scheduled scrape...');
    await scrapeQueue.add("scheduled-scrape", {}, {
      priority: 2
    });
  });
  
  // OPTION 3: Update details for old hackathons (once a day)
  cron.schedule("0 10 * * *", async () => { // 10 AM daily
    console.log('🔍 [10AM] Updating old hackathon details...');
    await detailQueue.add("update-old-details", {}, {
      delay: 60000, // Start 1 minute later
      priority: 3
    });
  });
  
  console.log('✅ Scheduler started. Next jobs:');
  console.log('   - Full scrape: 8 AM & 8 PM daily');
  console.log('   - Details update: 10 AM daily');
}

module.exports = startScheduler;