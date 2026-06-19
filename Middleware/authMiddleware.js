const jwt = require("jsonwebtoken");
const Users = require("../models/Users");

const authMiddleware = async (req , res  , next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ error: "Unauthorized" });
    }
 
    const token = authHeader.split(" ")[1];

    try {
        const decoded = jwt.verify(token, process.env.jwtToken);
        const user = await Users.findById(decoded.userId);

        if (!user) {
            return res.status(401).json({ error: "Unauthorized" });
        }
        req.user = user;
        next();
    } catch (error) {
        console.error("Error in authMiddleware:", error);
        return res.status(401).json({ error: "Unauthorized" });
       }
       
}


module.exports = authMiddleware;