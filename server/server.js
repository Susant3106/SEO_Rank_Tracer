import dns from "dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);
import "dotenv/config";
import connectDB from "./config/db.js";
import app from "./app.js";
import { startRankTrackingCron } from "./cron/rankTrackingCron.js";

connectDB();

// Start cron jobs
startRankTrackingCron();

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));