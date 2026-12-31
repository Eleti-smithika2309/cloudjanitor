import "dotenv/config";
import express from "express";
import cors from "cors";
import resourceRoutes from "./routes/resources.js";
import { connectDB } from "./config/db.js";
import { startReminderSchedule } from "./services/reminders.js";

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api", resourceRoutes);

// Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

// 404 for unknown routes
app.use((_req, res) => {
  res.status(404).json({ error: "Not found." });
});

// Global error handler
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Server error." });
});

let server;

async function start() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cloudjanitor";
  try {
    await connectDB(uri);
    server = app.listen(PORT, () => {
      console.log(`CloudJanitor server running on port ${PORT}`);
    });
    startReminderSchedule();
  } catch (err) {
    console.error("Failed to start server:", err.message);
    process.exit(1);
  }
}

// Only auto-start when run directly (npm start), not when imported (e.g. tests).
const isMainModule = process.argv[1]
  ? process.argv[1].replace(/\\/g, "/").endsWith("src/index.js")
  : false;
if (isMainModule) {
  start();
}

export { app, server, start };
