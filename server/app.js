import express from "express";
import cors from "cors";
import authROuter from "./routes/authRoutes.js";
import rankRouter from "./routes/rankRoutes.js";
import analysisRouter from "./routes/analysisRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.send("Server is running"));
app.get("/health", (req, res) => res.json({ success: true, status: "ok" }));
app.use("/api/auth", authROuter);
app.use("/api/rank", rankRouter);
app.use("/api/analysis", analysisRouter);

export default app;