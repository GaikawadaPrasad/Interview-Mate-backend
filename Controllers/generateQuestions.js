const {genrateQuestions} = require("../Service/gemini");

async function getQuestions(req , res){
    const {role , companyName} = req.body;
    try{
        const questions = await genrateQuestions(role , companyName);
        res.json({questions});
    }catch(error){
        console.error("Error in getQuestions:", error);
        res.status(500).json({error: "Failed to generate questions"});
    }   
}


module.exports = {
    getQuestions,
};