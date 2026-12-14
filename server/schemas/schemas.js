import { z } from "zod";

const text = (label) =>
    z.string({
        required_error: `${label} is required`,
        invalid_type_error: `${label} must be text`,
    });

// Accepts "example.com" or "https://example.com". Adds https:// when no scheme is given.
// Only http and https are allowed.
const urlField = text("URL")
    .trim()
    .min(1, "URL is required")
    .max(2048, "URL is too long")
    .transform((value, ctx) => {
        const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(value);
        const candidate = hasScheme ? value : `https://${value}`;
        let parsed;
        try {
            parsed = new URL(candidate);
        } catch {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Invalid URL format" });
            return z.NEVER;
        }
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
            ctx.addIssue({ code: z.ZodIssueCode.custom, message: "URL must start with http or https" });
            return z.NEVER;
        }
        return parsed.href;
    });

const emailField = text("Email")
    .trim()
    .toLowerCase()
    .max(254, "Email is too long")
    .email("Invalid email address");

export const registerSchema = z.object({
    name: text("Name").trim().min(1, "Name is required").max(50, "Name must be 50 characters or fewer"),
    email: emailField,
    password: text("Password").min(8, "Password must be at least 8 characters").max(72, "Password must be 72 characters or fewer"),
});

export const loginSchema = z.object({
    email: emailField,
    password: text("Password").min(1, "Password is required"),
});

export const analyzeSchema = z.object({
    url: urlField,
});

export const addKeywordSchema = z.object({
    keyword: text("Keyword").trim().min(1, "Keyword is required").max(100, "Keyword must be 100 characters or fewer"),
    url: urlField,
});