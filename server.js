// server.js
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const compression = require("compression");

const connectDB = require("./config/dbConnect");

// Import Routes
// Handle ESM vs CJS for foodRouter (usually default export in ESM)
const foodRouterImport = require("./routes/foodRouter");
const foodRouter = foodRouterImport.default || foodRouterImport;

const settingsRouter = require("./routes/settingsRouter");
const reviewRouter = require("./routes/reviewRouter");
const momentRouter = require("./routes/momentRouter");
const offerRouter = require("./routes/offerRouter");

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
app.use(compression()); // ⚡ Compress all HTTP responses
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

// Serve the uploads directory publicly with caching
app.use(
  "/uploads",
  express.static(UPLOADS_DIR, {
    maxAge: "1y",
    immutable: true,
    etag: true,
  })
);

// Connect MongoDB
connectDB();

// Routes
app.use("/api/food-items", foodRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/reviews", reviewRouter);
app.use("/api/moments", momentRouter);
app.use("/api/offers", offerRouter);
const dashboardRouter = require("./routes/dashboardRouter");
app.use("/api/dashboard", dashboardRouter);
const visitRouter = require("./routes/visitRouter");
app.use("/api/visits", visitRouter);

// Health check
app.get("/", (_req, res) => {
  const mongoose = require("mongoose");
  const states = ["disconnected", "connected", "connecting", "disconnecting"];
  const dbState = states[mongoose.connection.readyState] || "unknown";
  res.json({
    status: "ok",
    message: "✅ API is running",
    db: dbState,
    uptime: Math.floor(process.uptime()) + "s",
    ts: new Date().toISOString(),
  });
});

app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
