import { rateLimit } from "express-rate-limit";

// Limits each logged-in user (not each IP). Must be used AFTER the auth middleware.
export const userRateLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: () => Number(process.env.RATE_LIMIT_MAX) || 5,
    keyGenerator: (req) => String(req.userId),
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message: "Too many requests, try again in a minute" },
});