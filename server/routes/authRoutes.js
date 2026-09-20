import express from "express";
import { getUser, login, register } from "../controllers/authController.js";
import auth from "../middleware/auth.js";


const authROuter = express.Router();

authROuter.post('/register', register);
authROuter.post('/login', login);
authROuter.get('/user', auth, getUser);

export default authROuter;