const express = require("express");
const router = express.Router();
const {
  createReview,
  getFeaturedReviews,
  getAllReviews,
  updateReview,
  deleteReview,
} = require("../controllers/reviewController");

// Public routes
router.post("/", createReview); // Submit review from website
router.get("/featured", getFeaturedReviews); // Get featured reviews for display

// Admin routes
router.get("/all", getAllReviews); // Get all reviews for admin panel
router.put("/:id", updateReview); // Update review (toggle featured, edit, etc.)
router.delete("/:id", deleteReview); // Delete review

module.exports = router;
