import dns from 'dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import express from "express";
import cors from "cors";
import "dotenv/config";
import connectDB from "./config/db.js";
import authROuter from './routes/authroutes.js';
import rankRouter from './routes/rankRoutes.js';
import analysisRouter from './routes/analysisRoutes.js';
import { startRankTrackingCron } from './cron/rankTrackingCron.js';

connectDB()

const app = express()

app.use(cors())
app.use(express.json())

app.get('/', (req,res)=> res.send("Server is running"))
app.use("/api/auth", authROuter)
app.use("/api/rank", rankRouter);
app.use('/api/analysis', analysisRouter)

//Start  cron Jobs
startRankTrackingCron()
const PORT = process.env.PORT || 5000;
app.listen(PORT, ()=> console.log(`Server running on port ${PORT}`))