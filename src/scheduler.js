const cron = require("node-cron");
const scrapeQueue = require("./queues/scrape.queue");

function startScheduler() {
  cron.schedule("0 */6 * * *", async () => {
    await scrapeQueue.add("unstop");
  });
}

module.exports = startScheduler;
