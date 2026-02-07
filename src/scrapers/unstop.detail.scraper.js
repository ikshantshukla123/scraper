// src/scrapers/unstop.detail.scraper.js
const { chromium } = require("playwright");

async function scrapeUnstopDetails(url) {
  console.log(`🌐 Scraping details from: ${url}`);
  
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();

  try {
    await page.goto(url, {
      waitUntil: "networkidle",
      timeout: 60000,
    });

    // Wait for page to load
    await page.waitForSelector('body', { timeout: 10000 });

    const details = await page.evaluate(() => {
      console.log("🔍 Evaluating page content...");
      
      // Get all text for regex matching
      const bodyText = document.body.innerText;
      const html = document.body.innerHTML;
      
      // 1. DEADLINE - Look in multiple places
      let deadline = null;
      
      // Check for "days left" text
      const daysLeftMatch = bodyText.match(/(\d+\s+days?\s+left)/i);
      if (daysLeftMatch) {
        deadline = daysLeftMatch[1];
      }
      
      // Check for "Ends on" or "Deadline" sections
      const deadlineElements = document.querySelectorAll('[class*="deadline"], [class*="end"], [class*="timeline"]');
      for (const el of deadlineElements) {
        const text = el.textContent;
        if (text.includes('End') || text.includes('Deadline')) {
          deadline = text.trim().substring(0, 100);
          break;
        }
      }
      
      // 2. MODE - Online/Offline/Hybrid
      let mode = null;
      const modePatterns = [
        /(Online)/i,
        /(Offline)/i,
        /(Hybrid)/i
      ];
      
      for (const pattern of modePatterns) {
        const match = bodyText.match(pattern);
        if (match) {
          mode = match[1];
          break;
        }
      }
      
      // Also check specific mode elements
      const modeEl = document.querySelector('[class*="mode"], [class*="type"]');
      if (modeEl) {
        const modeText = modeEl.textContent;
        if (modeText.includes('Online')) mode = 'Online';
        else if (modeText.includes('Offline')) mode = 'Offline';
        else if (modeText.includes('Hybrid')) mode = 'Hybrid';
      }
      
      // 3. LOCATION - Look for location elements
      let location = null;
      
      // Try specific selectors first
      const locationSelectors = [
        '.location_text',
        '[class*="location"]',
        '[class*="venue"]',
        '[class*="place"]',
        '[class*="city"]'
      ];
      
      for (const selector of locationSelectors) {
        const el = document.querySelector(selector);
        if (el && el.textContent.trim()) {
          location = el.textContent.trim();
          break;
        }
      }
      
      // If not found, try to extract from text
      if (!location) {
        const locMatch = bodyText.match(/(Location|Venue|City)[:\s]+([^\n]+)/i);
        if (locMatch) location = locMatch[2]?.trim();
      }
      
      // 4. PRIZES - Look for prize money
      let prizes = null;
      
      // Look for ₹ or $ symbols
      const prizeElements = document.querySelectorAll('[class*="prize"], [class*="reward"], [class*="cash"]');
      for (const el of prizeElements) {
        const text = el.textContent;
        if (text.includes('₹') || text.includes('$') || text.includes('Cash') || text.includes('Prize')) {
          prizes = text.trim().substring(0, 200);
          break;
        }
      }
      
      // Also search in all text
      const prizeRegex = /(₹\s?[\d,]+(?:\s*[+\-]\s*₹\s?[\d,]+)*|Prize[\s\S]{1,200})/gi;
      const prizeMatches = bodyText.match(prizeRegex);
      if (prizeMatches) {
        prizes = prizeMatches.join(', ');
      }
      
      // 5. ELIGIBILITY - Your specific HTML structure
      let eligibility = null;
      
      // Based on your HTML: <div class="eligibility_sect withBdr">
      const eligibilitySections = document.querySelectorAll('[class*="eligibility"]');
      const eligibilityItems = [];
      
      for (const section of eligibilitySections) {
        // Get all eligibility items
        const items = section.querySelectorAll('[class*="eligi"], [class*="item"], div');
        for (const item of items) {
          const text = item.textContent.trim();
          if (text && !text.includes('Eligibility') && text.length < 100) {
            eligibilityItems.push(text);
          }
        }
        
        // If we found items, break
        if (eligibilityItems.length > 0) {
          eligibility = eligibilityItems.join(', ');
          break;
        }
      }
      
      // 6. DESCRIPTION - Get hackathon description
      let description = null;
      const descriptionEl = document.querySelector('[class*="description"], [class*="about"], [class*="detail"]');
      if (descriptionEl) {
        description = descriptionEl.textContent.trim().substring(0, 500);
      }
      
      // 7. REGISTRATION FEE
      let registrationFee = null;
      const feeMatch = bodyText.match(/(Registration Fee|Fee|Entry Fee)[:\s]+([^\n]+)/i);
      if (feeMatch) registrationFee = feeMatch[2]?.trim();
      
      // 8. TEAM SIZE
      let teamSize = null;
      const teamMatch = bodyText.match(/(Team Size|Members|Team)[:\s]+([^\n]+)/i);
      if (teamMatch) teamSize = teamMatch[2]?.trim();
      
      console.log("📊 Found details:", {
        deadline: deadline?.substring(0, 50),
        mode,
        location: location?.substring(0, 50),
        prizes: prizes?.substring(0, 50),
        eligibility: eligibility?.substring(0, 50),
        hasDescription: !!description
      });
      
      return {
        deadline,
        mode,
        location,
        prizes,
        eligibility,
        description,
        registrationFee,
        teamSize,
        scrapedAt: new Date().toISOString()
      };
      
    });

    console.log(`✅ Successfully scraped details from ${url}`);
    return details;
    
  } catch (error) {
    console.error(`❌ Failed to scrape ${url}:`, error.message);
    
    // Return empty but with error flag
    return {
      error: error.message,
      scrapedAt: new Date().toISOString()
    };
    
  } finally {
    await browser.close();
  }
}

module.exports = scrapeUnstopDetails;