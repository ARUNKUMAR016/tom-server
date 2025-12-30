import mongoose from "mongoose";
import Food from "../models/foodModel.js";
import dotenv from "dotenv";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/tom_db";

async function check() {
  await mongoose.connect(MONGO_URI);
  const items = await Food.find({});
  console.log(`Total items: ${items.length}`);
  items.forEach((it) => {
    console.log(`- ${it.name}: ${it.imageUrl}`);
  });
  process.exit(0);
}

check();
