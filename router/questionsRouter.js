const express = require("express");
const router = express.Router();
const { getQuestions } = require("../Controllers/generateQuestions");

router.post("/generate", getQuestions);


module.exports = router;