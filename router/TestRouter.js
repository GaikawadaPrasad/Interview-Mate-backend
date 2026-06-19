const express = require("express");
const authMiddleware = require("../Middleware/authMiddleware");
const router = express.Router();

const {getAllTests} = require("../Controllers/TestController");
const { getSuggestions, submitTestResult } = require("../Controllers/TestResultConstroller");

router.get("/all/:userId", authMiddleware, getAllTests);
router.post("/submit", authMiddleware, submitTestResult);
router.post("/suggestions", authMiddleware, getSuggestions);

module.exports = router;