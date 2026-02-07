// src/workers/detail.worker.js
const { Worker } = require("bullmq");
const scrapeUnstopDetails = require("../scrapers/unstop.detail.scraper");
const Hackathon = require("../models/Hackathon");

new Worker(
  "hackathon-details",
  async (job) => {
    const { id } = job.data;
    console.log(`\n🔍 [${job.id}] Processing details for hackathon ID: ${id}`);

    try {
      // 1. Find the hackathon
      const hackathon = await Hackathon.findById(id);
      if (!hackathon) {
        console.log(`❌ Hackathon ${id} not found`);
        return { skipped: true, reason: 'not_found' };
      }

      console.log(`📋 Hackathon: ${hackathon.title}`);
      console.log(`🌐 URL: ${hackathon.link}`);

      // 2. Scrape details
      console.log(`🔄 Scraping details...`);
      const details = await scrapeUnstopDetails(hackathon.link);
      
      // DEBUG: Show what we got
      console.log(`📊 SCRAPED DATA:`);
      console.log(`- Deadline: ${details.deadline || 'N/A'}`);
      console.log(`- Mode: ${details.mode || 'N/A'}`);
      console.log(`- Location: ${details.location || 'N/A'}`);
      console.log(`- Prizes: ${details.prizes ? details.prizes.substring(0, 50) + '...' : 'N/A'}`);
      console.log(`- Eligibility: ${details.eligibility || 'N/A'}`);
      console.log(`- Team Size: ${details.teamSize || 'N/A'}`);

      // 3. Clean the data
      const cleanedDetails = {};
      
      // Clean deadline (remove \n, extra spaces)
      if (details.deadline) {
        cleanedDetails.deadline = details.deadline.replace(/\n/g, ' ').trim();
      }
      
      // Clean mode (capitalize first letter)
      if (details.mode) {
        cleanedDetails.mode = details.mode.charAt(0).toUpperCase() + details.mode.slice(1);
      }
      
      // Clean location
      if (details.location) {
        cleanedDetails.location = details.location.trim();
      }
      
      // Clean prizes - extract just the prize amount
      if (details.prizes) {
        // Try to extract just the prize amount (₹ 30,000 or similar)
        const prizeMatch = details.prizes.match(/₹\s*[\d,]+/);
        if (prizeMatch) {
          cleanedDetails.prizes = prizeMatch[0];
        } else {
          // Take first 100 chars
          cleanedDetails.prizes = details.prizes.substring(0, 100).trim();
        }
      }
      
      // Clean eligibility
      if (details.eligibility) {
        cleanedDetails.eligibility = details.eligibility.trim();
      }
      
      // Clean team size
      if (details.teamSize) {
        cleanedDetails.teamSize = details.teamSize.trim();
      }
      
      // Clean description
      if (details.description) {
        cleanedDetails.description = details.description.substring(0, 500).trim();
      }
      
      // Add metadata
      cleanedDetails.detailsScrapedAt = new Date();
      cleanedDetails.lastUpdated = new Date();

      console.log(`\n💾 CLEANED DATA FOR SAVING:`);
      console.log(JSON.stringify(cleanedDetails, null, 2));

      // 4. Update database - FORCE UPDATE ALL FIELDS
      const result = await Hackathon.findByIdAndUpdate(
        id,
        {
          $set: cleanedDetails
        },
        { 
          new: true,
          runValidators: false // Disable validators for now
        }
      );

      if (result) {
        console.log(`\n✅ SUCCESSFULLY UPDATED DATABASE!`);
        console.log(`Title: ${result.title}`);
        console.log(`Deadline in DB: ${result.deadline}`);
        console.log(`Mode in DB: ${result.mode}`);
        console.log(`Location in DB: ${result.location}`);
        console.log(`Prizes in DB: ${result.prizes}`);
        console.log(`Eligibility in DB: ${result.eligibility}`);
        
        // Verify the update
        const verify = await Hackathon.findById(id);
        console.log(`\n🔍 VERIFICATION - Fields in database:`);
        console.log(`- deadline: ${verify.deadline}`);
        console.log(`- mode: ${verify.mode}`);
        console.log(`- location: ${verify.location}`);
        console.log(`- prizes: ${verify.prizes}`);
        console.log(`- eligibility: ${verify.eligibility}`);
        
        return {
          success: true,
          hackathonId: id,
          title: hackathon.title,
          updatedFields: Object.keys(cleanedDetails)
        };
      } else {
        console.log(`❌ Database update returned null/undefined`);
        return { success: false, error: 'Update returned null' };
      }

    } catch (error) {
      console.error(`\n❌ CRITICAL ERROR for ${id}:`);
      console.error(error.message);
      console.error(error.stack);

      // Try to save error info
      try {
        await Hackathon.findByIdAndUpdate(id, {
          lastUpdated: new Date(),
          detailScrapeError: error.message.substring(0, 200)
        }, { runValidators: false });
      } catch (dbError) {
        console.error('Failed to save error:', dbError.message);
      }

      throw error;
    }
  },
  {
    connection: {
      host: "127.0.0.1",
      port: 6379,
    },
    concurrency: 1,
    attempts: 2
  }
);

console.log("👷 Detail worker started and ready!");