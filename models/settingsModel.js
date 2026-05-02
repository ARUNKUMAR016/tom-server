const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    openingTime: { type: String, default: "11:00" },
    closingTime: { type: String, default: "22:00" },
    closedDays: { type: [String], default: [] }, // e.g. ["Monday"]
    specialClosedDates: { type: [Date], default: [] },
    isShopOpen: { type: Boolean, default: true }, // Manual override
    heroImage: { type: String, default: "" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Settings", settingsSchema);
