const express = require("express");
const router = express.Router();
const authMiddleware = require("../Middleware/authMiddleware");
const { getSuggestions } = require("../Controllers/TestResultConstroller");

router.post("/results", authMiddleware, getSuggestions);

module.exports = router;

