// src/workers/scrape.worker.js - ENHANCED
const { Worker } = require("bullmq");
const scrapeUnstop = require("../scrapers/unstop.scraper");
const Hackathon = require("../models/Hackathon");
const detailQueue = require("../queues/detail.queue");

new Worker(
  "scrape-hackathons",
  async (job) => {
    const jobType = job.name || "default";
    console.log(`🚀 Starting ${jobType} scrape job...`);
    
    try {
      // Different behavior based on job type
      let hackathons;
      
      if (jobType === "update-old-details") {
        // Only scrape hackathons that haven't been updated in 3 days
        const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
        const oldHackathons = await Hackathon.find({
          lastUpdated: { $lt: threeDaysAgo },
          isActive: true
        }).limit(50); // Limit to 50 for updates
        
        hackathons = oldHackathons.map(h => ({
          title: h.title,
          organizer: h.organizer,
          link: h.link,
          source: h.source
        }));
        
        console.log(`🔄 Updating ${hackathons.length} old hackathons`);
      } else {
        // Full scrape (default)
        hackathons = await scrapeUnstop();
        console.log(`✅ Scraped ${hackathons.length} hackathons`);
      }
      
      // Save to MongoDB
      const results = [];
      for (const h of hackathons) {
        try {
          const saved = await Hackathon.findOneAndUpdate(
            { link: h.link },
            { 
              $set: {
                ...h,
                lastUpdated: new Date()
              },
              $setOnInsert: {
                scrapedAt: new Date(),
                isActive: true
              }
            },
            { upsert: true, new: true }
          );
          
          // Queue for detail scraping if needed
          const shouldScrapeDetails = 
            !saved.detailsScrapedAt || 
            new Date() - saved.detailsScrapedAt > 24 * 60 * 60 * 1000; // Older than 24h
            
          if (shouldScrapeDetails) {
            await detailQueue.add(
              "detail",
              { id: saved._id, jobType },
              {
                delay: Math.random() * 10000, // Random delay 0-10s
                attempts: 2
              }
            );
            results.push({ id: saved._id, action: 'queued-for-details' });
          } else {
            results.push({ id: saved._id, action: 'skipped-details' });
          }
          
        } catch (error) {
          console.error(`Error saving ${h.link}:`, error.message);
        }
      }
      
      const queued = results.filter(r => r.action === 'queued-for-details').length;
      console.log(`📊 ${hackathons.length} processed, ${queued} queued for details`);
      
      return {
        success: true,
        jobType,
        total: hackathons.length,
        queuedForDetails: queued,
        timestamp: new Date().toISOString()
      };
      
    } catch (error) {
      console.error(`❌ ${jobType} job failed:`, error);
      throw error;
    }
  },
  {
    connection: {
      host: process.env.REDIS_HOST || "127.0.0.1",
      port: process.env.REDIS_PORT || 6379,
    },
    concurrency: 1,
    limiter: {
      max: 2, // Max 2 jobs
      duration: 60000 // per minute
    }
  }
);

console.log("👷 Scrape worker started (handles: full-scrape, update-old-details, manual-trigger)");