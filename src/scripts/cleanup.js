// scripts/cleanup.js
const Hackathon = require('../models/Hackathon');

async function cleanupOldData() {
  // Delete hackathons older than 1 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 1);
  
  const result = await Hackathon.deleteMany({
    lastUpdated: { $lt: sixMonthsAgo },
    isActive: false // Only delete inactive ones
  });
  
  console.log(`🧹 Cleaned up ${result.deletedCount} old hackathons`);
}

// Run via cron
cleanupOldData();