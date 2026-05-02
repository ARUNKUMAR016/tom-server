const express = require("express");
const Settings = require("../models/settingsModel");
const router = express.Router();
const multer = require("multer");
const cloudinary = require("cloudinary").v2;
const dotenv = require("dotenv");

dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/* ---------------------------------- multer -------------------------------- */
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
});

/* ---------------------------- Cloudinary Helper --------------------------- */
async function uploadToCloudinary(fileBuffer) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "taste_of_madurai/settings",
        resource_type: "image",
        format: "webp",
        transformation: [
          { width: 1200, height: 1200, crop: "limit", quality: "auto" },
        ],
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      },
    );
    stream.end(fileBuffer);
  });
}

// GET settings (create if not exists)
router.get("/", async (req, res) => {
  try {
    let settings = await Settings.findOne();
    if (!settings) {
      settings = await Settings.create({});
    }
    res.set("Cache-Control", "public, max-age=300");
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// PUT update settings
router.put("/", upload.single("heroImage"), async (req, res) => {
  try {
    const {
      openingTime,
      closingTime,
      closedDays,
      specialClosedDates,
      isShopOpen,
    } = req.body;

    let settings = await Settings.findOne();
    if (!settings) {
      settings = new Settings();
    }

    if (openingTime !== undefined) settings.openingTime = openingTime;
    if (closingTime !== undefined) settings.closingTime = closingTime;

    // Parse JSON strings if they come as strings (Multipart/form-data)
    if (closedDays !== undefined) {
      try {
        settings.closedDays =
          typeof closedDays === "string" ? JSON.parse(closedDays) : closedDays;
      } catch (e) {
        settings.closedDays = [];
      }
    }

    if (specialClosedDates !== undefined) {
      try {
        settings.specialClosedDates =
          typeof specialClosedDates === "string"
            ? JSON.parse(specialClosedDates)
            : specialClosedDates;
      } catch (e) {
        settings.specialClosedDates = [];
      }
    }

    // Handle booleans that might come as strings "true"/"false"
    if (isShopOpen !== undefined) {
      settings.isShopOpen = String(isShopOpen) === "true";
    }

    // Handle Image Upload
    if (req.file) {
      const imageUrl = await uploadToCloudinary(req.file.buffer);
      settings.heroImage = imageUrl;
    }

    await settings.save();
    res.json(settings);
  } catch (error) {
    console.error("Update settings error:", error);
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
