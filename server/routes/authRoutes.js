import express from "express";
import { getUser, login, register } from "../controllers/authController.js";
import auth from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { loginSchema, registerSchema } from "../schemas/schemas.js";

const authROuter = express.Router();

authROuter.post("/register", validate(registerSchema), register);
authROuter.post("/login", validate(loginSchema), login);
authROuter.get("/user", auth, getUser);

export default authROuter;