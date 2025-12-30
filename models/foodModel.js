// models/FoodItem.js
import mongoose from "mongoose";

const FoodItemSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [120, "Name is too long"],
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      minlength: [10, "Description should be at least 10 characters"],
      maxlength: [1000, "Description is too long"],
    },
    imageUrl: {
      type: String,
      default: null,
    },
    rate: {
      type: Number,
      required: [true, "Rate is required"],
      min: [0, "Rate must be a positive number"],
    },
    type: {
      type: String,
      enum: ["veg", "nonveg"],
      default: "veg",
      required: true,
    },
    vegan: {
      type: Boolean,
      default: false,
    },
    glutenFree: {
      type: Boolean,
      default: false,
    },
    ingredients: {
      type: [String],
      default: [],
      set: (arr) => {
        if (!Array.isArray(arr)) return [];
        const seen = new Set();
        const result = [];
        for (const raw of arr) {
          const v = String(raw ?? "").trim();
          if (!v) continue;
          const key = v.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            result.push(v);
          }
        }
        return result;
      },
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "Add at least one ingredient",
      },
    },

    /* NEW: Menu Category */
    category: {
      type: String,
      enum: ["main_course", "appetizer", "drink", "combo"],
      default: "main_course",
      required: true,
      index: true,
    },

    /* NEW: Spice Level (0–5) */
    spiceLevel: {
      type: Number,
      min: [0, "Spice level must be between 0 and 5"],
      max: [5, "Spice level must be between 0 and 5"],
      default: 0,
    },

    // Optional: flag for menu availability (keep if useful)
    isAvailable: {
      type: Boolean,
      default: true,
    },

    // Chef's Recommended flag
    isChefRecommended: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

// Business rule: Non-veg cannot be vegan
FoodItemSchema.pre("validate", function (next) {
  if (this.type === "nonveg" && this.vegan) {
    this.vegan = false;
  }
  next();
});

// Helpful text index for quick search
FoodItemSchema.index({
  name: "text",
  description: "text",
  ingredients: "text",
});

// Clean JSON output
FoodItemSchema.set("toJSON", {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret._id;
    return ret;
  },
});

const FoodItem =
  mongoose.models.FoodItem || mongoose.model("FoodItem", FoodItemSchema);
export default FoodItem;
