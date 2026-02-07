const { Worker } = require("bullmq");
const scrapeUnstop = require("../scrapers/unstop.scraper");
const Hackathon = require("../models/Hackathon");

new Worker(
  "scrape-hackathons",
  async job => {
    const data = await scrapeUnstop();

    for (const h of data) {
      await Hackathon.updateOne(
        { link: h.link },
        { $set: h },
        { upsert: true }
      );
    }

    return { count: data.length };
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
  }
);
