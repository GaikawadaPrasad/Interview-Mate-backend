const {testTestCases} = require("../Service/gemini");

async function testCode(req , res){
    const {code , language , testCases} = req.body;
    try{
        const testResults = await testTestCases(code , language , testCases);
        console.log("Test Results: ", testResults);
        res.json({testResults});
    }catch(error){
        console.error("Error in testCode:", error);
        res.status(500).json({error: "Failed to test code"});
    }
}

module.exports = {
    testCode,
};