const { chromium } = require("playwright");

async function scrapeUnstop() {
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const page = await browser.newPage();

  await page.goto("https://unstop.com/hackathons", {
    waitUntil: "networkidle",
    timeout: 60000,
  });

  // ✅ Load ALL hackathons
  let previousCount = 0;

  while (true) {
    await page.evaluate(() =>
      window.scrollTo(0, document.body.scrollHeight)
    );
    await page.waitForTimeout(2500);

    const count = await page.$$eval(
      "a[href^='/hackathons/']",
      els => els.length
    );

    if (count === previousCount) break;
    previousCount = count;
  }

  // ✅ Extract
  const data = await page.evaluate(() => {
    return Array.from(
      document.querySelectorAll("a[href^='/hackathons/']")
    ).map(card => ({
      title: card.querySelector("h3")?.innerText?.trim(),
      organizer: card.querySelector("p")?.innerText?.trim(),
      link: "https://unstop.com" + card.getAttribute("href"),
      source: "unstop",
      scrapedAt: new Date(),
    }));
  });

  await browser.close();
  return data;
}

module.exports = scrapeUnstop;
