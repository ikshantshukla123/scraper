// src/models/Hackathon.js
const mongoose = require('mongoose');

const hackathonSchema = new mongoose.Schema({
  // Basic info
  title: { type: String, required: true },
  organizer: String,
  link: { type: String, required: true, unique: true },
  source: { type: String, default: 'unstop' },
  
  // List scraping metadata
  page: Number,
  scrapedAt: { type: Date, default: Date.now },
  detailsScrapedAt: Date,
  lastUpdated: { type: Date, default: Date.now },
  
  // Details (from detail scraper)
  deadline: String,
  mode: String, // Online, Offline, Hybrid
  location: String,
  prizes: String,
  eligibility: String,
  description: String,
  registrationFee: String,
  teamSize: String,
  
  // Error tracking
  detailScrapeError: String,
  detailScrapeFailures: { type: Number, default: 0 },
  
  // Status
  isActive: { type: Boolean, default: true }
  
}, { 
  timestamps: true, // This adds createdAt and updatedAt
  strict: false // Allow extra fields during development
});

// Remove strict: false in production

module.exports = mongoose.model('Hackathon', hackathonSchema);