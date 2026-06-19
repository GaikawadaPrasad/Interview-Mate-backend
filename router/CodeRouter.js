const express = require("express");
const router = express.Router();

const { executeCodeController } = require("../Controllers/codeController");
const { testCode} = require("../Controllers/TestTestCasesController");

router.post("/execute" , executeCodeController);
router.post("/test" , testCode);

module.exports = router;