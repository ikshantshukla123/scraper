const cron = require("node-cron");
const runScrapeJob = require("./jobs/job.scrape");

function startScheduler() {
  // Every 6 hours
  cron.schedule("0 */6 * * *", async () => {
    await runScrapeJob();
  });

  console.log("Scheduler started");
}

module.exports = startScheduler;
