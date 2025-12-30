const express = require("express");
const router = express.Router();
const Visit = require("../models/visitModel");

// POST /api/visits/track
// Increments today's visit count
router.post("/track", async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD

    // Upsert: Find today's doc and increment, or create distinct doc
    await Visit.findOneAndUpdate(
      { date: today },
      { $inc: { count: 1 } },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true });
  } catch (error) {
    console.error("Track visit error:", error);
    res.status(500).json({ message: "Failed to track visit" });
  }
});

module.exports = router;
