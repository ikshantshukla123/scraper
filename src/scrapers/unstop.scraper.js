// src/scrapers/unstop.scraper.js
const { chromium } = require("playwright");

async function scrapeUnstop() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  console.log("Navigating to Unstop hackathons...");
  await page.goto("https://unstop.com/hackathons", {
    waitUntil: "networkidle",
    timeout: 60000,
  });

  const allHackathons = new Map();
  let currentPage = 1;
  const maxPages = 100; // Increase limit to get all pages

  // Wait for initial content
  await page.waitForTimeout(3000);

  // Scroll to bottom to ensure pagination is loaded
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(1000);

  while (currentPage <= maxPages) {
    console.log(`\n=== Processing Page ${currentPage} ===`);

    // 1. Extract current page items
    const pageItems = await extractHackathons(page);
    console.log(`Found ${pageItems.length} hackathons on page ${currentPage}`);

    // Add to map (deduplicate by link)
    const startCount = allHackathons.size;
    pageItems.forEach(item => {
      if (!allHackathons.has(item.link)) {
        allHackathons.set(item.link, { ...item, page: currentPage });
      }
    });

    const newItems = allHackathons.size - startCount;
    console.log(`Added ${newItems} new items. Total unique: ${allHackathons.size}`);

    // 2. Try to click next page number
    const nextPageNum = currentPage + 1;
    console.log(`Looking for page ${nextPageNum} button...`);

    // FIRST: Scroll to pagination area
    await page.evaluate(() => {
      const pagination = document.querySelector('.pagination, .page-numbers, [class*="pagination"]');
      if (pagination) {
        pagination.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    await page.waitForTimeout(1000);

    // Try to click the page number
    let clicked = false;

    // Method 1: Direct click on numbered button
    try {
      const selector = `span.number:has-text("${nextPageNum}")`;
      const button = await page.$(selector);

      if (button && await button.isVisible()) {
        console.log(`Found page ${nextPageNum} button`);
        await button.click({ force: true });
        clicked = true;
      }
    } catch (error) {
      console.log(`Method 1 failed: ${error.message}`);
    }

    // Method 2: Alternative click if first fails
    if (!clicked && nextPageNum <= 20) { // Only try for reasonable page numbers
      clicked = await clickPageNumberFallback(page, nextPageNum);
    }

    if (!clicked) {
      console.log(`Could not find or click page ${nextPageNum} button.`);
      console.log("Checking if we're at the last page...");

      // Check if next page number exists in DOM
      const hasNextPage = await page.evaluate((nextPageNum) => {
        const pageButtons = document.querySelectorAll('.number');
        for (const btn of pageButtons) {
          const text = btn.textContent.trim();
          const pageNum = parseInt(text);
          if (!isNaN(pageNum) && pageNum === nextPageNum) {
            return true;
          }
        }
        return false;
      }, nextPageNum);

      if (!hasNextPage) {
        console.log("✅ No more pages available. Reached the end!");
        break;
      } else {
        console.log(`⚠️ Page ${nextPageNum} exists but couldn't click it. Trying alternative...`);

        // Try JavaScript click
        const jsClicked = await page.evaluate((pageNum) => {
          const button = Array.from(document.querySelectorAll('span.number'))
            .find(span => span.textContent.trim() === pageNum.toString());

          if (button) {
            button.click();
            return true;
          }
          return false;
        }, nextPageNum);

        if (jsClicked) {
          console.log(`✅ Clicked page ${nextPageNum} via JavaScript`);
          clicked = true;
        }
      }
    } else {
      console.log(`✅ Successfully clicked page ${nextPageNum}`);
    }

    // 3. Wait for next page to load
    console.log("Waiting for page to load...");
    await page.waitForTimeout(4000);

    // ❌ Removed progress saving - data goes directly to MongoDB
    // if (nextPageNum % 5 === 0) {
    //   saveProgress(Array.from(allHackathons.values()));
    // }

    currentPage = nextPageNum;
  }

  await browser.close();

  const results = Array.from(allHackathons.values());
  console.log(`\n🎉 SCRAPING COMPLETE!`);
  console.log(`📊 Total pages scraped: ${currentPage - 1}`);
  console.log(`📊 Total hackathons collected: ${results.length}`);

  // ❌ Removed JSON saving when called by worker - results go to MongoDB instead
  // saveFinalResults(results);

  return results;
}

async function clickPageNumberFallback(page, pageNumber) {
  console.log(`Trying fallback method for page ${pageNumber}...`);

  // Try different selectors
  const selectors = [
    `span.waves-effect:has-text("${pageNumber}")`,
    `span.no-hover:has-text("${pageNumber}")`,
    `[class*="page"]:has-text("${pageNumber}")`,
    `button:has-text("${pageNumber}")`,
    `a:has-text("${pageNumber}")`
  ];

  for (const selector of selectors) {
    try {
      const button = await page.$(selector);
      if (button && await button.isVisible()) {
        console.log(`Found with selector: ${selector}`);
        await button.click({ force: true });
        return true;
      }
    } catch (error) {
      // Continue
    }
  }

  return false;
}

async function extractHackathons(page) {
  return await page.evaluate(() => {
    const items = [];
    const seenLinks = new Set();

    // Find all hackathon links
    const links = document.querySelectorAll('a[href*="/hackathons/"]');

    links.forEach(link => {
      const href = link.getAttribute('href');
      if (href && !href.includes('#') && !seenLinks.has(href)) {
        seenLinks.add(href);

        // Find the card container
        let card = link;
        let title = '';
        let organizer = '';

        // Go up a few levels to find the card
        for (let i = 0; i < 5 && card.parentElement; i++) {
          card = card.parentElement;

          // Try to extract title
          if (!title) {
            const titleEl = card.querySelector('h3, h4, [class*="title"], [class*="name"]');
            if (titleEl) title = titleEl.textContent.trim();
          }

          // Try to extract organizer
          if (!organizer) {
            const orgEl = card.querySelector('p, [class*="org"], [class*="company"], [class*="organizer"]');
            if (orgEl) organizer = orgEl.textContent.trim();
          }
        }

        // If still no title, use link text
        if (!title) {
          title = link.textContent.trim() || 'Untitled Hackathon';
        }

        items.push({
          title: title,
          organizer: organizer || 'Unknown',
          link: href.startsWith('http') ? href : `https://unstop.com${href}`,
          source: 'unstop',
          scrapedAt: new Date().toISOString(),
        });
      }
    });

    return items;
  });
}

function saveProgress(data) {
  const fs = require('fs');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `unstop-progress-${timestamp}.json`;
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(`💾 Progress saved to ${filename}`);
}

function saveFinalResults(data) {
  const fs = require('fs');
  const timestamp = new Date().toISOString().split('T')[0];
  const filename = `unstop-hackathons-${timestamp}.json`;
  fs.writeFileSync(filename, JSON.stringify(data, null, 2));
  console.log(`💾 Final results saved to ${filename}`);

  // Also save a summary
  const summary = {
    total: data.length,
    lastUpdated: new Date().toISOString(),
    sources: {
      unstop: data.length
    },
    sample: data.slice(0, 5)
  };

  fs.writeFileSync(`unstop-summary-${timestamp}.json`, JSON.stringify(summary, null, 2));
  console.log(`📊 Summary saved to unstop-summary-${timestamp}.json`);
}

// Run the scraper
if (require.main === module) {
  const args = process.argv.slice(2);

  if (args.includes('--analyze')) {
    // Quick analysis function
    (async () => {
      const browser = await chromium.launch({ headless: true });
      const page = await browser.newPage();

      await page.goto("https://unstop.com/hackathons");
      await page.waitForTimeout(5000);

      // Scroll to see pagination
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      await page.waitForTimeout(2000);

      const info = await page.evaluate(() => {
        const pageButtons = document.querySelectorAll('.number');
        const buttonsInfo = Array.from(pageButtons).map(btn => ({
          text: btn.textContent.trim(),
          class: btn.className,
          visible: btn.offsetParent !== null
        }));

        return {
          totalButtons: pageButtons.length,
          buttons: buttonsInfo,
          maxPage: Math.max(...buttonsInfo.map(b => parseInt(b.text)).filter(n => !isNaN(n)))
        };
      });

      console.log("\n=== PAGINATION ANALYSIS ===");
      console.log(`Total page buttons: ${info.totalButtons}`);
      console.log(`Maximum page number: ${info.maxPage}`);
      console.log("\nPage buttons:");
      info.buttons.forEach((btn, i) => {
        console.log(`${i + 1}. Page ${btn.text} - ${btn.class} (visible: ${btn.visible})`);
      });

      await browser.close();
    })();
  } else {
    scrapeUnstop()
      .then(results => {
        console.log(`\n✅ Final: ${results.length} hackathons`);
      })
      .catch(console.error);
  }
}

module.exports = scrapeUnstop;