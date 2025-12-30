import mongoose from "mongoose";
import { v2 as cloudinary } from "cloudinary";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import Food from "../models/foodModel.js"; // Ensure extensions for ESM

// Adjust path as needed based on where you run it.
// Assuming running from root: node scripts/migrate-images.js
dotenv.config();

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tom_db";
const UPLOADS_DIR = path.join(process.cwd(), "uploads");

async function connectDB() {
  await mongoose.connect(MONGO_URI);
  console.log("✅ Database connected");
}

async function uploadFile(filePath) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader.upload(
      filePath,
      {
        folder: "taste_of_madurai/food_items",
        use_filename: true,
        unique_filename: true,
        overwrite: false,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );
  });
}

async function migrate() {
  try {
    await connectDB();

    // Find items with local images
    // Assuming local images start with "/uploads/" or similar logic
    const items = await Food.find({
      imageUrl: { $regex: /^\/uploads\// },
    });

    console.log(`Found ${items.length} items with local images.`);

    for (const item of items) {
      const localPathRelative = item.imageUrl; // e.g., "/uploads/1735...webp"
      // Remove leading slash if present to join correctly, or just use basename
      // Actually, my server code saved it as `/uploads/${filename}`
      // So path.join(process.cwd(), item.imageUrl) should work if we handle the leading slash

      // Safe path construction
      const fileName = path.basename(localPathRelative);
      const absolutePath = path.join(UPLOADS_DIR, fileName);

      if (fs.existsSync(absolutePath)) {
        console.log(`Uploading: ${fileName}...`);
        try {
          const newUrl = await uploadFile(absolutePath);
          console.log(`   -> Uploaded to: ${newUrl}`);

          item.imageUrl = newUrl;
          await item.save();
          console.log(`   -> Database updated.`);
        } catch (uplErr) {
          console.error(`   Errors uploading ${fileName}:`, uplErr.message);
        }
      } else {
        console.warn(`   ⚠️ Local file not found: ${absolutePath}`);
      }
    }

    console.log("Migration complete.");
    process.exit(0);
  } catch (err) {
    console.error("Migration failed:", err);
    process.exit(1);
  }
}

migrate();
