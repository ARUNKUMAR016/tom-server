const Review = require("../models/reviewModel");

// Create a new review (Public - from website form)
const createReview = async (req, res) => {
  try {
    const { name, content, rating, email, phone } = req.body;

    if (!name || !content || !rating) {
      return res
        .status(400)
        .json({ message: "Please provide name, content, and rating" });
    }

    const review = await Review.create({
      name,
      content,
      rating: Number(rating),
      role: "Guest",
      email: email || "",
      phone: phone || "",
      isFeatured: false, // New reviews start as not featured
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get FEATURED reviews only (for public website display)
const getFeaturedReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ isFeatured: true })
      .sort({ rating: -1, createdAt: -1 })
      .limit(10);

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Get ALL reviews (for admin panel)
const getAllReviews = async (req, res) => {
  try {
    const reviews = await Review.find({}).sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Update review (Admin - toggle featured status, edit, etc.)
const updateReview = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const review = await Review.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

// Delete review (Admin)
const deleteReview = async (req, res) => {
  try {
    const { id } = req.params;
    const review = await Review.findByIdAndDelete(id);

    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json({ message: "Review deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
};

module.exports = {
  createReview,
  getFeaturedReviews,
  getAllReviews,
  updateReview,
  deleteReview,
};
