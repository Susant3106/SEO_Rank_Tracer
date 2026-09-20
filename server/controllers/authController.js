import User from "../models/User.js";
import bcrypt from 'bcrypt' 
import jwt from "jsonwebtoken"

// genrate JWT token
const genrateToken = (id)=>{
    return jwt.sign({id},process.env.JWT_SECRET,{expiresIn : "30d"})
}
//Regiter user
export const register = async (req, res)=> {
    try {
        const {name , email , password} = req.body;
        if(!name || !email || !password) return res.status(400).jon({success : false , message : "All fields are required"});
        //check if user exists
        const existingUser = await User.findOne({email})
        if(existingUser) return res.status(400).json({success: false , message : "User Already exists"});
        // Hash Password
        const hashedPassword = await bcrypt.hash(password, await bcrypt.genSalt(10))
        //cretae user
        const user = await User.create({name, email, password : hashedPassword})
        const token = genrateToken (user._id);
        
        res.status(201).json({success: true, token , user})
    } catch (error) {
        console.error("Register error:",error.message)
        res.status(500).json({success: false , message : "server error"})
    }
}

// Login User
export const login = async (req, res)=> {
    try {
        const {email , password} = req.body;
        if(!email|| !password) return res.status(400).jon({success : false , message : "All fields are required"});
        //find user
        const user = await User.findOne({email})
        if(!user) return res.status(400).json({success: false , message : "Invalid credentials"});
        //check pasword
        const isMatch = await bcrypt.compare(password, user.password)
        if(!isMatch){
            return res.status(400).json({success: false , message : "Invalid credentials"});
        }
        const token = genrateToken (user._id);
        
        res.status(201).json({success: true, token , user})
    } catch (error) {
        console.error("Register error:",error.message)
        res.status(500).json({success: false , message : "server error"})
    }
}
// get current user  
export const getUser = async (req, res)=> {
    try {
        const user = await User.findById(req.userId).select("-password");
        if(!user){
            return  res.status(400).json({success: false , message : "User not found"});
        }
        res.json({success: true, user})
    } catch (error) {
        console.error("Get uer error:",error.message)
        res.status(500).json({success: false , message : "server error"})
    }
}