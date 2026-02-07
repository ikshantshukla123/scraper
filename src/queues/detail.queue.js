const { Queue } = require("bullmq");

const detailQueue = new Queue("hackathon-details", {
  connection: {
    host: "127.0.0.1",
    port: 6379,
  },
});

module.exports = detailQueue;
