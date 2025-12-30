// routes/momentRouter.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const Moment = require("../models/momentModel");
require("dotenv").config();

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Multer configuration for memory storage (Cloudinary upload)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

// Helper function to upload to Cloudinary
async function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "taste_of_madurai/moments",
        resource_type: "image",
        format: "webp",
        transformation: [
          { width: 1200, height: 1200, crop: "limit", quality: "auto" },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
    stream.end(fileBuffer);
  });
}

// GET all moments (public)
router.get("/", async (req, res) => {
  try {
    const { active } = req.query;
    const filter = active === "true" ? { isActive: true } : {};
    const moments = await Moment.find(filter).sort({
      displayOrder: 1,
      createdAt: -1,
    });
    res.json(moments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET single moment
router.get("/:id", async (req, res) => {
  try {
    const moment = await Moment.findById(req.params.id);
    if (!moment) {
      return res.status(404).json({ error: "Moment not found" });
    }
    res.json(moment);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// POST create new moment
router.post("/", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "Image is required" });
    }

    const { caption, displayOrder, isActive } = req.body;

    // Upload to Cloudinary
    const imageUrl = await uploadToCloudinary(req.file.buffer);

    const moment = new Moment({
      imageUrl,
      caption: caption || "",
      displayOrder: displayOrder ? parseInt(displayOrder) : 0,
      isActive:
        isActive !== undefined
          ? isActive === "true" || isActive === true
          : true,
    });

    await moment.save();
    res.status(201).json(moment);
  } catch (error) {
    console.error("Create moment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// PUT update moment
router.put("/:id", upload.single("image"), async (req, res) => {
  try {
    const moment = await Moment.findById(req.params.id);
    if (!moment) {
      return res.status(404).json({ error: "Moment not found" });
    }

    const { caption, displayOrder, isActive } = req.body;

    // Update fields
    if (caption !== undefined) moment.caption = caption;
    if (displayOrder !== undefined)
      moment.displayOrder = parseInt(displayOrder);
    if (isActive !== undefined)
      moment.isActive = isActive === "true" || isActive === true;

    // Update image if new one provided
    if (req.file) {
      // Upload new image to Cloudinary
      const newImageUrl = await uploadToCloudinary(req.file.buffer);
      moment.imageUrl = newImageUrl;
      // Note: Old Cloudinary images are not auto-deleted to prevent accidental removal
      // You can implement Cloudinary deletion if needed using cloudinary.uploader.destroy()
    }

    await moment.save();
    res.json(moment);
  } catch (error) {
    console.error("Update moment error:", error);
    res.status(500).json({ error: error.message });
  }
});

// DELETE moment
router.delete("/:id", async (req, res) => {
  try {
    const moment = await Moment.findById(req.params.id);
    if (!moment) {
      return res.status(404).json({ error: "Moment not found" });
    }

    // Note: Cloudinary image cleanup can be added here if needed
    // Extract public_id from imageUrl and use cloudinary.uploader.destroy(public_id)

    await Moment.findByIdAndDelete(req.params.id);
    res.json({ message: "Moment deleted successfully" });
  } catch (error) {
    console.error("Delete moment error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
