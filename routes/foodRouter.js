// routes/foodRouter.js
import { Router } from "express";
import mongoose from "mongoose";
import multer from "multer";
import path from "path";
import fs from "fs";
import Food from "../models/foodModel.js";

const router = Router();

/* -------------------------- uploads bootstrapping -------------------------- */
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

/* ---------------------------------- multer -------------------------------- */
const ACCEPTED_MIMES = ["image/png", "image/jpg", "image/jpeg", "image/webp"];
const storage = multer.diskStorage({
  destination: function (_req, _file, cb) {
    cb(null, UPLOADS_DIR);
  },
  filename: function (_req, file, cb) {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${Date.now()}${ext}`); // e.g. 1724939130123.png
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    if (ACCEPTED_MIMES.includes(file.mimetype)) cb(null, true);
    else cb(new Error("Only PNG/JPG/JPEG/WEBP images are allowed"));
  },
});

/* --------------------------------- helpers -------------------------------- */
const CATEGORY_ENUM = ["main_course", "appetizer", "drink", "combo"];

const toBool = (v) => v === true || String(v).toLowerCase() === "true";
const toNum = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};
const safeUnlink = (absPath) => {
  try {
    if (absPath && fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch {}
};
const relToAbs = (maybeRootedPath) =>
  path.join(process.cwd(), String(maybeRootedPath || "").replace(/^[\\/]+/, ""));

const parseIngredients = (v) => {
  // Accept array, JSON string, or comma-separated
  if (Array.isArray(v)) return v;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return [];
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // fall through to CSV
    }
    return s
      .split(",")
      .map((x) => String(x || "").trim())
      .filter(Boolean);
  }
  return [];
};

/* ----------------------------------- GET ---------------------------------- */
/**
 * List all (with filters)
 * Query params:
 *  - q: text search (name/description/ingredients)
 *  - category: main_course | appetizer | drink | combo
 *  - type: veg | nonveg
 *  - vegan: true|false
 *  - glutenFree: true|false
 *  - available: true|false
 *  - spiceMin: 0..5
 *  - spiceMax: 0..5
 *  - sort: "-createdAt", "rate", etc.
 */
router.get("/", async (req, res) => {
  try {
    const {
      q,
      category,
      type,
      vegan,
      glutenFree,
      available,
      spiceMin,
      spiceMax,
      sort,
    } = req.query || {};

    const filter = {};

    if (q && String(q).trim()) {
      filter.$text = { $search: String(q).trim() };
    }
    if (category && CATEGORY_ENUM.includes(String(category))) {
      filter.category = String(category);
    }
    if (type && (type === "veg" || type === "nonveg")) {
      filter.type = type;
    }
    if (vegan !== undefined) filter.vegan = toBool(vegan);
    if (glutenFree !== undefined) filter.glutenFree = toBool(glutenFree);
    if (available !== undefined) filter.isAvailable = toBool(available);

    // spice range
    const min = Number.isFinite(+spiceMin) ? +spiceMin : undefined;
    const max = Number.isFinite(+spiceMax) ? +spiceMax : undefined;
    if (min !== undefined || max !== undefined) {
      filter.spiceLevel = {};
      if (min !== undefined) filter.spiceLevel.$gte = Math.max(0, Math.floor(min));
      if (max !== undefined) filter.spiceLevel.$lte = Math.min(5, Math.floor(max));
    }

    const sortSpec = sort ? String(sort).split(",").join(" ") : "-createdAt";

    const items = await Food.find(filter).sort(sortSpec).lean();
    res.json(items);
  } catch (err) {
    console.error("List food error:", err);
    res.status(500).json({ message: "Failed to fetch items" });
  }
});

/* ---------------------------------- POST ---------------------------------- */
/**
 * Create (multipart/form-data; field name: "image")
 * Body accepts:
 *  - name, description, rate, type, vegan, glutenFree, ingredients, isAvailable
 *  - category (NEW): main_course | appetizer | drink | combo
 *  - spiceLevel (NEW): 0..5
 */
router.post("/", upload.single("image"), async (req, res) => {
  try {
    const {
      name,
      description,
      rate,
      type = "veg",
      vegan = false,
      glutenFree = false,
      ingredients = "[]",
      isAvailable = true,

      // NEW
      category = "main_course",
      spiceLevel = 0,
    } = req.body || {};

    if (!name?.trim()) {
      if (req.file) safeUnlink(req.file.path);
      return res.status(400).json({ message: "Name is required" });
    }
    if (!req.file) {
      return res.status(400).json({ message: "Image file is required" });
    }

    const rateNum = toNum(rate);
    if (!Number.isFinite(rateNum) || rateNum <= 0) {
      safeUnlink(req.file.path);
      return res.status(400).json({ message: "Rate must be a positive number" });
    }

    if (!description?.trim() || description.trim().length < 10) {
      safeUnlink(req.file.path);
      return res
        .status(400)
        .json({ message: "Description must be at least 10 chars" });
    }

    const categoryNorm = CATEGORY_ENUM.includes(String(category))
      ? String(category)
      : null;
    if (!categoryNorm) {
      safeUnlink(req.file.path);
      return res.status(400).json({
        message: "Category must be one of main_course, appetizer, drink, combo",
      });
    }

    const spiceNum = Math.floor(Number(spiceLevel));
    if (!Number.isInteger(spiceNum) || spiceNum < 0 || spiceNum > 5) {
      safeUnlink(req.file.path);
      return res
        .status(400)
        .json({ message: "Spice level must be an integer between 0 and 5" });
    }

    const ingArr = parseIngredients(ingredients);
    const imageUrl = `/uploads/${req.file.filename}`;

    const created = await Food.create({
      name: name.trim(),
      description: description.trim(),
      rate: rateNum,
      type: type === "nonveg" ? "nonveg" : "veg",
      vegan: toBool(vegan) && type !== "nonveg", // guard here too
      glutenFree: toBool(glutenFree),
      ingredients: ingArr,
      isAvailable: toBool(isAvailable),
      imageUrl,

      // NEW
      category: categoryNorm,
      spiceLevel: spiceNum,
    });

    res.status(201).json(created);
  } catch (err) {
    console.error("Create food error:", err);
    if (req.file && fs.existsSync(req.file.path)) {
      safeUnlink(req.file.path);
    }
    const message =
      err?.errors
        ? Object.values(err.errors)
            .map((e) => e.message)
            .join(", ")
        : err?.message || "Failed to create item";
    res.status(400).json({ message });
  }
});

/* ----------------------------------- GET ---------------------------------- */
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }
    const item = await Food.findById(id).lean();
    if (!item) return res.status(404).json({ message: "Item not found" });
    res.json(item);
  } catch (err) {
    console.error("Get food by id error:", err);
    res.status(500).json({ message: "Failed to fetch item" });
  }
});

/* --------------------------------- DELETE --------------------------------- */
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }
    const deleted = await Food.findByIdAndDelete(id);
    if (!deleted) return res.status(404).json({ message: "Item not found" });

    // Attempt to remove local file if it was stored in /uploads
    if (deleted.imageUrl?.startsWith("/uploads/")) {
      const filePath = relToAbs(deleted.imageUrl);
      safeUnlink(filePath);
    }

    return res.status(204).end();
  } catch (err) {
    console.error("Delete food error:", err);
    return res.status(500).json({ message: "Failed to delete item" });
  }
});

/* ------------------------------ PUT/PATCH update -------------------------- */
router.put("/:id", upload.single("image"), updateFood);
router.patch("/:id", upload.single("image"), updateFood);

async function updateFood(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      if (req.file) safeUnlink(req.file.path);
      return res.status(400).json({ message: "Invalid item id" });
    }

    // whitelist fields we can update
    const allowed = [
      "name",
      "description",
      "rate",
      "type",
      "vegan",
      "glutenFree",
      "ingredients",
      "isAvailable",
      // NEW:
      "category",
      "spiceLevel",
    ];
    const update = {};
    for (const k of allowed) {
      if (req.body[k] !== undefined) update[k] = req.body[k];
    }

    // normalize types
    if (update.rate !== undefined) update.rate = toNum(update.rate);
    if (update.type !== undefined)
      update.type = update.type === "nonveg" ? "nonveg" : "veg";
    if (update.vegan !== undefined)
      update.vegan = toBool(update.vegan);
    if (update.glutenFree !== undefined)
      update.glutenFree = toBool(update.glutenFree);
    if (update.isAvailable !== undefined)
      update.isAvailable = toBool(update.isAvailable);
    if (update.ingredients !== undefined) {
      update.ingredients = parseIngredients(update.ingredients);
    }
    if (update.category !== undefined) {
      if (!CATEGORY_ENUM.includes(String(update.category))) {
        if (req.file) safeUnlink(req.file.path);
        return res.status(400).json({
          message:
            "Category must be one of main_course, appetizer, drink, combo",
        });
      }
      update.category = String(update.category);
    }
    if (update.spiceLevel !== undefined) {
      const s = Math.floor(Number(update.spiceLevel));
      if (!Number.isInteger(s) || s < 0 || s > 5) {
        if (req.file) safeUnlink(req.file.path);
        return res
          .status(400)
          .json({ message: "Spice level must be an integer between 0 and 5" });
      }
      update.spiceLevel = s;
    }

    // Enforce business rule: non-veg cannot be vegan
    if (update.type === "nonveg" && update.vegan === true) {
      update.vegan = false;
    }

    // If a new image is uploaded, set new URL and delete old file
    if (req.file) {
      const newUrl = `/uploads/${req.file.filename}`;
      const existing = await Food.findById(id).lean();
      if (!existing) {
        safeUnlink(req.file.path);
        return res.status(404).json({ message: "Item not found" });
      }

      if (existing.imageUrl?.startsWith("/uploads/")) {
        const oldPath = relToAbs(existing.imageUrl);
        safeUnlink(oldPath);
      }
      update.imageUrl = newUrl;
    }

    if (Object.keys(update).length === 0) {
      return res.status(400).json({ message: "No updatable fields provided" });
    }

    const updated = await Food.findByIdAndUpdate(id, update, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ message: "Item not found" });
    res.json(updated);
  } catch (err) {
    console.error("Update food error:", err);
    if (req.file && fs.existsSync(req.file.path)) {
      safeUnlink(req.file.path);
    }
    res.status(400).json({ message: err?.message || "Failed to update item" });
  }
}

export default router;
