import express from "express";
import auth from "../middleware/auth.js";
import { userRateLimiter } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import { analyzeSchema } from "../schemas/schemas.js";
import { analyzeUrl, deleteAnalysis, getAnalyses, getAnalysis } from "../controllers/analysisController.js";

const analysisRouter = express.Router();

analysisRouter.post("/analyze", auth, validate(analyzeSchema), userRateLimiter, analyzeUrl);
analysisRouter.get("/list", auth, getAnalyses);
analysisRouter.get("/:id", auth, getAnalysis);
analysisRouter.delete("/:id", auth, deleteAnalysis);

export default analysisRouter;