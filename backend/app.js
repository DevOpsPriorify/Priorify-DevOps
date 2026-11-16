const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const adminRoutes = require("./src/routes/admin.routes");
const feedbackRoutes = require("./src/routes/feedback.routes");
const sentimentRoutes = require("./src/routes/Sentiment_routes");
const feedbackGraphsRoutes = require("./src/routes/feedbackgraphs");

function createApp(getDatabaseState = () => mongoose.connection.readyState) {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // Health check
  app.get("/health", (req, res) => {
    const databaseConnected = getDatabaseState() === 1;

    if (!databaseConnected) {
      return res.status(503).json({
        status: "unhealthy",
        database: "disconnected"
      });
    }

    res.status(200).json({
      status: "healthy",
      service: "priorify-backend",
      database: "connected"
    });
  });

  // API routes
  app.use("/api/admin", adminRoutes);
  app.use("/api/feedback", feedbackRoutes);
  app.use("/api/sentiment", sentimentRoutes);
  app.use("/api/feedbackgraphs", feedbackGraphsRoutes);

  return app;
}

const app = createApp();

module.exports = { app, createApp };