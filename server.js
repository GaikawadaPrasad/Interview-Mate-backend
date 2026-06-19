const express = require("express");
const cors = require("cors");
require("dotenv").config();
const app = express();
const mongoose = require("mongoose");

app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGODB_URI).then(() => {
    console.log("Connected to MongoDB");
}).catch((error) => {
    console.error("Error connecting to MongoDB:", error);
});

app.get("/" , (req , res) => {
    res.send("API is running");
});



const userRouter = require("./router/UserRouter");
app.use("/api/users" , userRouter);
const codeRouter = require("./router/CodeRouter");
app.use("/api/code" ,  codeRouter);

const questionsRouter = require("./router/questionsRouter");
app.use("/api/questions" , questionsRouter);

const testSuggestionRouter = require("./router/TestSuggestionRouter");
app.use("/api/test-suggestions" , testSuggestionRouter);

const testRouter = require("./router/TestRouter");
app.use("/api/test" , testRouter);

const PORT = process.env.PORT || 5000;

app.listen(PORT , () => {
    console.log(`Server is running on port ${PORT}`);
})