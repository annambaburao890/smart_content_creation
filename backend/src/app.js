const express = require("express");
const cors = require("cors");
const contentRoutes = require("./routes/content");
const authRoutes = require("./routes/auth");
const historyRoutes = require("./routes/history");

// Initialize Express app
const app = express();

// Middleware
app.use(
  cors({
    origin: process.env.FRONTEND_URL || "https://smart-content-creation.vercel.app",
    credentials: true,
  })
);
app.use(express.json());

// Routes
app.use("/api/content", contentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/history", historyRoutes);

// Basic error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: "Something went wrong!"});
});

module.exports = app;
