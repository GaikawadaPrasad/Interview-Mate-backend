const TestResult = require("../models/TestResult");

const getAllTests = async (req, res) => {
    try {
        console.log("req.user:", req.user);
        console.log("req.params.userId:", req.params.userId);

        if (!req.user) {
            return res.status(401).json({
                error: "Unauthorized"
            });
        }

        console.log("getAllTests called for user:", req.params.userId);

        const testResults = await TestResult.find({
            userId: req.params.userId,
        });

        res.status(200).json(testResults);

    } catch (error) {
        console.error("Error in getAllTests:", error);

        res.status(500).json({
            error: "Failed to get test results",
        });
    }
};

module.exports = {
    getAllTests,
};