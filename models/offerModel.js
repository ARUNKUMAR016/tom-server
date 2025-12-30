const mongoose = require("mongoose");

const offerSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String, required: true },
    price: { type: String, required: true },
    originalPrice: String,
    tag: { type: String, default: "Special Offer" },
    color: {
      type: String,
      default: "from-brand-primary to-brand-secondary",
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Offer", offerSchema);
