
const express = require("express");
const cors = require("cors");

const contentRoutes = require("./routes/content");
const authRoutes = require("./routes/auth");
const historyRoutes = require("./routes/history");

const app = express();

// Allowed frontend URLs
const allowedOrigins = [
  process.env.FRONTEND_URL,
  "https://smart-content-creation.vercel.app",
  "http://localhost:5173"
].filter(Boolean);

// CORS configuration
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests without an Origin header (Postman, server-to-server)
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

// Body parsing middleware
app.use(express.json());

// Health check
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Smart Content Creation backend is running!",
    status: "OK"
  });
});

// API routes
app.use("/api/content", contentRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/history", historyRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Backend Error:", err.message);

  res.status(500).json({
    success: false,
    message: err.message || "Something went wrong!"
  });
});

module.exports = app;
