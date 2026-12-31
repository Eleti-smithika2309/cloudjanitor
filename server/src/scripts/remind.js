import "dotenv/config";
import { connectDB, disconnectDB } from "../config/db.js";
import { runReminders } from "../services/reminders.js";

async function main() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/cloudjanitor";
  await connectDB(uri);
  try {
    const result = await runReminders();
    console.log("Reminder run complete:", result);
  } finally {
    await disconnectDB();
  }
}

main().catch((err) => {
  console.error("Reminder script failed:", err.message);
  process.exit(1);
});
