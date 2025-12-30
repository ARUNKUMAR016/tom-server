const express = require("express");
const router = express.Router();
// Handle ESM/CJS interop for models
const FoodItemImport = require("../models/foodModel");
const FoodItem = FoodItemImport.default || FoodItemImport;
const Offer = require("../models/offerModel");
const Review = require("../models/reviewModel");
const Moment = require("../models/momentModel");
const Visit = require("../models/visitModel");

// GET /api/dashboard/stats
// GET /api/dashboard/stats
router.get("/stats", async (req, res) => {
  try {
    const today = new Date();
    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      last7Days.push(d.toISOString().split("T")[0]);
    }

    const [
      totalItems,
      activeOffers,
      totalReviews,
      totalMoments,
      totalActiveItems,
      visitStats,
      recentReviews,
      visitorTrend,
    ] = await Promise.all([
      FoodItem.countDocuments({}),
      Offer.countDocuments({ isActive: true }),
      Review.countDocuments({}),
      Moment.countDocuments({}),
      FoodItem.countDocuments({ isAvailable: true }),
      Visit.aggregate([{ $group: { _id: null, total: { $sum: "$count" } } }]),
      Review.find().sort({ createdAt: -1 }).limit(5),
      Visit.find({ date: { $in: last7Days } }).sort({ date: 1 }),
    ]);

    const totalVisits = visitStats[0]?.total || 0;

    // Map trends to last 7 days (fill missing days with 0)
    const trendData = last7Days.map((date) => {
      const dayData = visitorTrend.find((v) => v.date === date);
      return { name: date, visits: dayData ? dayData.count : 0 };
    });

    res.json({
      totalItems,
      totalActiveItems,
      activeOffers,
      totalReviews,
      totalMoments,
      totalVisits,
      recentReviews,
      visitorTrend: trendData,
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    res.status(500).json({ message: "Failed to fetch dashboard stats" });
  }
});

module.exports = router;
