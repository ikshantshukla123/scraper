# Terminal 1: Redis
redis-server

# Terminal 2: Server + Scheduler
node src/server.js

# Terminal 3: Scrape worker
node src/workers/scrape.worker.js

# Terminal 4: Detail worker (optional 2 instances)
node src/workers/detail.worker.js
Keep src/scheduler.js - It's essential for production

Update it to run 2 times daily (8 AM & 8 PM)

Update workers to handle different job types

Use PM2 or Docker for production deployment

Add monitoring to see scheduled job status

Your scraper will now automatically:

Scrape new hackathons twice daily

Update details for old hackathons daily

Keep your database fresh with minimal manual intervention!