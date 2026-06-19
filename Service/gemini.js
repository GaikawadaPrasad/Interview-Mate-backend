const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();
const ai = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// Helper: strip markdown fences and parse JSON from Gemini response
function parseGeminiJSON(text) {
  // Strategy 1: strip markdown fences and parse
  try {
    let cleaned = text
      .replace(/```json\s*/gi, "")
      .replace(/```\s*/g, "")
      .trim();
    return JSON.parse(cleaned);
  } catch (e) {
    // Strategy 2: find JSON object in text
    try {
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e2) {
      // ignore
    }
    // Strategy 3: find JSON array in text
    try {
      const arrMatch = text.match(/\[[\s\S]*\]/);
      if (arrMatch) {
        return JSON.parse(arrMatch[0]);
      }
    } catch (e3) {
      // ignore
    }
    // Fallback: return the raw text wrapped in an object
    console.warn("parseGeminiJSON: Could not parse response, returning raw text");
    return { summary: text, score: 0, strengths: [], weaknesses: [], suggestions: [], codingReview: { quality: "N/A", issues: [] } };
  }
}

async function executeCode(code, language) {
  const prompt = `
Analyze this ${language} code.

Rules:
- If the code runs successfully, return ONLY the program output.
- If there is any error, return ONLY the error message.
- Do not explain.
- Do not add markdown.
- Do not say "Here is your output".
- Do not include extra text.

Code:
${code}
`;

  try {
    const model = ai.getGenerativeModel({
      model: "gemini-2.5-flash",
    });

    const CodeResult = await model.generateContent(prompt);

    console.log("Result: ", CodeResult.response.text());

    return CodeResult.response.text();
  } catch (error) {
    console.error("Error executing code:", error);
    throw error;
  }
}

async function genrateQuestions(role, companyName) {
  const prompt = `
  You are an expert technical interviewer who creates company-specific coding assessments.

Generate an interview assessment based on:

Company Name:
${companyName}

Job Role:
${role}


Create exactly 12 questions:

1. Aptitude Section:
Generate exactly 5 aptitude MCQ questions.

Requirements:
- Questions should match the difficulty level expected for the given company and role.
- Include:
  - question
  - 4 options
  - correct option

Topics:
- logical reasoning
- quantitative aptitude
- probability
- percentages
- time and work
- data interpretation


2. Technical / Role Based Section:
Generate exactly 5 technical MCQ questions.

The questions must be related to the given role.

Examples:
For Frontend Developer:
- JavaScript
- React
- HTML
- CSS
- browser concepts

For Backend Developer:
- APIs
- databases
- authentication
- server concepts
- backend architecture

For Full Stack Developer:
- frontend + backend + database

For Data Roles:
- SQL
- Python
- data structures
- analytics

Include:
- question
- 4 options
- correct option


3. Coding Section:
Generate exactly 2 coding problems.

Problems should be similar to LeetCode style.

For each coding problem include:

- title
- difficulty (Easy/Medium/Hard)
- problemStatement
- inputFormat
- outputFormat
- constraints
- examples
    - input
    - output
    - explanation

- testCases

Generate 5 test cases per coding problem.

Each test case:
{
  "input": "",
  "expectedOutput": ""
}


IMPORTANT RULES:

- Questions must be relevant to ${companyName} hiring style.
- Questions must match ${role} expectations.
- Do not mention that you are AI.
- Do not add explanations outside JSON.
- Return ONLY valid JSON.
- JSON must be directly usable with JSON.parse().
- All keys must use double quotes.


Return exactly this structure:

{
  "companyName": "",
  "role": "",

  "aptitudeQuestions": [
    {
      "id": 1,
      "question": "",
      "options": [
        "",
        "",
        "",
        ""
      ],
      "correctOption": ""
    }
  ],

  "technicalQuestions": [
    {
      "id": 6,
      "question": "",
      "options": [
        "",
        "",
        "",
        ""
      ],
      "correctOption": ""
    }
  ],

  "codingQuestions": [
    {
      "id": 11,
      "title": "",
      "difficulty": "",
      "problemStatement": "",
      "inputFormat": "",
      "outputFormat": "",
      "constraints": [],

      "examples": [
        {
          "input": "",
          "output": "",
          "explanation": ""
        }
      ],

      "testCases": [
        {
          "input": "",
          "expectedOutput": ""
        }
      ]
    }
  ]
}
  `;

  try {
    const model = ai.getGenerativeModel({
      model: "gemini-2.5-flash",
    });
    const QuestionsResult = await model.generateContent(prompt);
    const rawText = QuestionsResult.response.text();
    const parsed = parseGeminiJSON(rawText);
    return parsed;
  } catch (error) {
    console.error("Error generating questions:", error);
    throw error;
  }
}

async function testTestCases(code, language, testCases) {
  const prompt = `
You are a coding test evaluator.

Your task is to test the given code against the provided test cases.

Programming Language:
${language}

Code:
\`\`\`
${code}
\`\`\`

Test Cases:
${JSON.stringify(testCases, null, 2)}

Instructions:
1. Understand what the code does.
2. Execute the logic mentally for each test case.
3. Compare the actual output with the expected output.
4. Decide whether each test case passes or fails.
5. Return ONLY valid JSON. Do not add markdown or explanations.

Response format:

{
  "status": "passed" | "failed",
  "totalTests": number,
  "passedTests": number,
  "failedTests": number,
  "results": [
    {
      "input": "test input",
      "expected": "expected output",
      "actual": "actual output",
      "status": "passed" | "failed"
    }
  ]
}

If the code has an error, return:

{
  "status": "failed",
  "error": "error message"
}
`;

  const model = ai.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  try {
    const TestCasesResult = await model.generateContent(prompt);
    const rawText = TestCasesResult.response.text();
    const parsed = parseGeminiJSON(rawText);
    return parsed;
  } catch (err) {
    console.error("Error testing test cases:", err);
    throw err;
  }
}

async function testSuggestions(questions, code, language, answers) {
  const prompt = `

You are an expert coding interview evaluator.

Analyze this candidate performance.

Programming Language:
${language}


Candidate Code:

\`\`\`
${code}
\`\`\`


Questions:

${JSON.stringify(questions, null, 2)}


Candidate Answers:

${JSON.stringify(answers, null, 2)}



Your task:

1. Compare answers with correct answers.
2. Evaluate coding approach.
3. Find strong areas.
4. Find weak areas.
5. Give improvement suggestions.
6. Group analysis by topic and section.


Return ONLY JSON.

Format:

{
 "score":0,

 "strengths":[
    {
      "topic":"",
      "section":"",
      "reason":""
    }
 ],

 "weaknesses":[
    {
      "topic":"",
      "section":"",
      "reason":""
    }
 ],

 "suggestions":[
    ""
 ],

 "codingReview":{
    "quality":"",
    "issues":[]
 },

 "summary":""
}

`;

  const model = ai.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  try {
    const result = await model.generateContent(prompt);
    const rawText = result.response.text();
    const parsed = parseGeminiJSON(rawText);
    return parsed;
  } catch (err) {
    console.error("Error generating suggestions:", err);
    throw err;
  }
}


module.exports = {
  executeCode,
  genrateQuestions,
  testTestCases,
  testSuggestions,
};
