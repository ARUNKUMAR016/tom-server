// server.js
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");

const connectDB = require("./config/dbConnect");
const { default: router } = require("./routes/foodRouter");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Ensure uploads folder exists
const UPLOADS_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  console.log("📁 Created uploads directory:", UPLOADS_DIR);
}

// Middleware
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Serve the uploads directory publicly with caching
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    maxAge: "1y", // Cache for 1 year (images rarely change)
    immutable: true, // Tell browser the file will never change
    etag: true, // Enable ETags for validation
  })
);

// Connect MongoDB
connectDB();

// Routes
app.use("/api/food-items", router);
app.use("/api/settings", require("./routes/settingsRouter"));

// Health check
app.get("/", (_req, res) => res.send("✅ API is running"));

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
