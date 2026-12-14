import { addKeyword, deleteKeyword, getKeyword, getKeywords, refreshKeyword, toggleTracking } from "../controllers/rankController.js";
import auth from "../middleware/auth.js";
import { userRateLimiter } from "../middleware/rateLimiters.js";
import { validate } from "../middleware/validate.js";
import { addKeywordSchema } from "../schemas/schemas.js";
import express from "express";

const rankRouter = express.Router();

rankRouter.post("/add", auth, validate(addKeywordSchema), addKeyword);
rankRouter.get("/list", auth, getKeywords);
rankRouter.get("/:id", auth, getKeyword);
rankRouter.post("/:id/refresh", auth, userRateLimiter, refreshKeyword);
rankRouter.put("/:id/toggle", auth, toggleTracking);
rankRouter.delete("/:id", auth, deleteKeyword);

export default rankRouter;