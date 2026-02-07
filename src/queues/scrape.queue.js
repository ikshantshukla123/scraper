const { Queue } = require("bullmq");

const scrapeQueue = new Queue("scrape-hackathons", {
  connection: {
    host: process.env.REDIS_HOST || "127.0.0.1",
    port: process.env.REDIS_PORT || 6379,
  },
});

module.exports = scrapeQueue;
