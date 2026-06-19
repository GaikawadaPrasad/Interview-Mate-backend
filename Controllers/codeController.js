const { executeCode } = require("../Service/gemini");

const executeCodeController = async (req, res) => {
  try {
    const { code, language } = req.body;
    if (!code || !language) {
      return res
        .status(400)
        .json({ message: "Code and language are required" });
    }
    const output = await executeCode(code, language);
    res.json({ output });
  } catch (error) {
    console.error("Error in executeCode controller: ", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

module.exports = {executeCodeController};
