const mongoose = require("mongoose");

const hackathonSchema = new mongoose.Schema(
  {
    title: String,
    organizer: String,
    deadline: String,
    link: { type: String, unique: true },
    source: String,
    scrapedAt: Date,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Hackathon", hackathonSchema);
