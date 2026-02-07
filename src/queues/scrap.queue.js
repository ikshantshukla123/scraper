const { Queue } = require("bullmq");

const scrapeQueue = new Queue("scrape-hackathons", {
  connection: {
    host: "127.0.0.1",
    port: 6379,
  },
});

module.exports = scrapeQueue;
