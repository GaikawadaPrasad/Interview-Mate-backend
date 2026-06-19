const express = require("express");
const router = express.Router();
const {getUserById , createUser , loginUser} = require("../Controllers/UserController");


router.post("/register", createUser);
router.post("/login", loginUser);
router.get("/find/:id", getUserById);

module.exports = router;