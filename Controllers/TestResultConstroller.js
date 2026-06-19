const TestResult = require("../models/TestResult");
const { testSuggestions } = require("../Service/gemini");

const getAllTests = async (req, res) => {
  try {
    const userId = req.user ? req.user._id : req.params.userId;
    if (!userId) {
      return res.status(400).json({ error: "User ID is required" });
    }
    const testResults = await TestResult.find({ userId }).sort({ date: -1 });
    res.json(testResults);
  } catch (error) {
    console.error("Error in getAllTests:", error);
    res.status(500).json({ error: "Failed to fetch test results" });
  }
};

const submitTestResult = async (req, res) => {
  try {
    const { userId, questions } = req.body;

    // Auto-score the structural answers (Aptitude/Technical) on the backend
    let correctCount = 0;
    questions.forEach((q) => {
      if (q.answer && q.correctAnswer) {
        // normalize text strings to avoid failure on trailing spaces or mixed casing
        if (
          q.answer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase()
        ) {
          correctCount++;
        }
      }
    });

    const testResult = new TestResult({
      userId: userId || (req.user ? req.user._id : null),
      questions: questions.map((q) => ({
        question: q.question,
        answer: q.answer || "",
        correctAnswer: q.correctAnswer || "Evaluated by system",
      })),
      score: correctCount,
      date: new Date(),
    });

    if (!testResult.userId) {
      return res
        .status(400)
        .json({ error: "userId is required to save test results" });
    }

    await testResult.save();
    res.status(201).json({ message: "Test saved successfully!", testResult });
  } catch (error) {
    console.error("Error in submitTestResult:", error);
    res.status(500).json({ error: "Failed to process and save test results" });
  }
};

const getSuggestions = async (req, res) => {
  const { questions, code, language, answers, testResultId } = req.body;

  if (!questions || !Array.isArray(questions) || questions.length === 0) {
    return res.status(400).json({ error: "Questions are required" });
  }

  try {
    const suggestions = await testSuggestions(
      questions,
      code || "",
      language || "javascript",
      answers || [],
    );

    // Save or update test result (non-blocking — don't let save failure block response)
    try {
      const aiScorePercent = suggestions?.score || 0;
      const totalQuestionsCount = questions.length;
      const scaledScore = Math.round((aiScorePercent / 100) * totalQuestionsCount);

      if (testResultId) {
        // Update existing test result with the scaled AI score
        const updatedResult = await TestResult.findByIdAndUpdate(
          testResultId,
          { score: scaledScore },
          { new: true }
        );
        if (updatedResult) {
          console.log(`Updated test result ${testResultId} with scaled AI score ${scaledScore} (raw AI score: ${aiScorePercent}%)`);
        } else {
          console.warn(`Test result ID ${testResultId} was provided but not found in database.`);
        }
      } else {
        // Fallback: create a new test result if no ID was provided
        const testResult = new TestResult({
          userId: req.user ? req.user._id : null,
          questions: questions.map((q, index) => ({
            question: typeof q === "string" ? q : q.question || JSON.stringify(q),
            answer: answers?.[index] || "",
            correctAnswer: "Evaluated by system",
          })),
          score: scaledScore,
          date: new Date(),
        });
        await testResult.save();
        console.log(`Created new test result with scaled AI score ${scaledScore} (raw AI score: ${aiScorePercent}%)`);
      }
    } catch (saveErr) {
      console.error("Failed to save or update test result from suggestions:", saveErr);
    }

    res.json({ suggestions });
  } catch (error) {
    console.error("Error in getSuggestions:", error);
    res.status(500).json({ error: "Failed to get suggestions" });
  }
};

module.exports = {
  getSuggestions,
    getAllTests,
    submitTestResult,
};
