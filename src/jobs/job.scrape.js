const Hackathon = require("../models/Hackathon");
const scrapeUnstop = require("../scrapers/unstop.scraper");

async function runScrapeJob() {
  console.log("Running scrape job...");

  const hackathons = await scrapeUnstop();

  if (!Array.isArray(hackathons)) {
    console.error("Scraper did not return array:", hackathons);
    return;
  }

  console.log("SCRAPED COUNT:", hackathons.length);

  for (const h of hackathons) {
    await Hackathon.updateOne(
      { link: h.link },
      { $set: h },
      { upsert: true }
    );
  }

  console.log("Scrape job finished");
}

module.exports = runScrapeJob;
