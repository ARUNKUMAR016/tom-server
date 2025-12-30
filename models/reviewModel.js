const mongoose = require("mongoose");

const reviewSchema = mongoose.Schema(
  {
    name: { type: String, required: true },
    role: { type: String, default: "Guest" },
    content: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    isFeatured: { type: Boolean, default: false, index: true },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Review", reviewSchema);
