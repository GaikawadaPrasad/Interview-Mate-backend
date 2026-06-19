const Users = require("../models/Users");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const getUserById = async (req, res) => {
    try {
        const user = await Users.findById(req.params.id);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json(user);
    }
    catch (error) {
        console.error("Error in getUserById:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};
const createUser = async (req, res) => {
    try {
        const {username, email, password} = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const existingUser = await Users.findOne({$or: [{ email }, { username }]});
        if (existingUser) {
            return res.status(400).json({ message: "User with this email or username already exists" });
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new Users({username, email, password: hashedPassword});
        await newUser.save();

        const token = jwt.sign({ userId: newUser._id }, process.env.jwtToken, { expiresIn: "1d" });

        const userResponse = newUser.toObject();
        delete userResponse.password;

        res.status(201).json({ user: userResponse, token });
    }
    catch (error) { 
        console.error("Error in createUser:", error);
        res.status(500).json({ message: "Internal server error" });
    }
};


const loginUser = async(req,res)=>{
    try {
        const {email,password}=req.body;

    const user = await Users.findOne({email});

    if(!user){
        return res.status(404).json({
            message:"User not found"
        });
    }
    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if(!isPasswordMatch){
        return res.status(401).json({   message: "Invalid credentials" });
    }

    const token = jwt.sign({ userId: user._id }, process.env.jwtToken, { expiresIn: "1d" });

    const userResponse = user.toObject();
    delete userResponse.password;
    
    res.json({ user: userResponse, token });
    } catch (error) {
        console.error("Error in loginUser:", error);
        res.status(500).json({ message: "Internal server error" });
    }
}

module.exports = {
    getUserById,
    createUser,
    loginUser
};