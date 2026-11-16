// const express  = require("express");
// const mongoose = require("mongoose");
// const cors     = require("cors");
// require("dotenv").config();

// const adminRoutes     = require("./src/routes/admin.routes");
// const feedbackRoutes  = require("./src/routes/feedback.routes");
// const sentimentRoutes = require("./src/routes/Sentiment_routes"); // ← NEW

// const app = express();
// app.use(cors());
// app.use(express.json({ limit: "50mb" }));
// app.use(express.urlencoded({ limit: "50mb", extended: true }));
// app.use("/api/admin",     adminRoutes);
// app.use("/api/feedback",  feedbackRoutes);
// app.use("/api/sentiment", sentimentRoutes); // ← NEW

// mongoose
//   .connect(process.env.MONGO_URI)
//   .then(() => {
//     console.log("MongoDB connected");
//     app.listen(process.env.PORT || 5000, () =>
//       console.log(`Server running on port ${process.env.PORT || 5000}`)
//     );
//   })
//   .catch((err) => console.error("Mongo connection error:", err));

const dns = require("dns");

// Fix Node.js MongoDB SRV DNS resolution
dns.setServers(["1.1.1.1", "8.8.8.8"]);

const express  = require("express");
const mongoose = require("mongoose");
const cors     = require("cors");
require("dotenv").config();

const adminRoutes = require("./src/routes/admin.routes");
const feedbackRoutes = require("./src/routes/feedback.routes");
const sentimentRoutes = require("./src/routes/Sentiment_routes");
const feedbackGraphsRoutes = require("./src/routes/feedbackgraphs");

const app = express();

app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

app.use("/api/admin", adminRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/sentiment", sentimentRoutes);
app.use("/api/feedbackgraphs", feedbackGraphsRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("MongoDB connected");

    app.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error("Mongo connection error:", err));
