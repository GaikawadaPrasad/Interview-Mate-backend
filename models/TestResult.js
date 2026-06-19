const mongoose =  require('mongoose');

const testSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true 
    },
    questions: [
        {
            question: String,
            answer: String,
            correctAnswer: String
        }
    ],
    score: Number,
    date: {
        type: Date,
        default: Date.now
    },
    
})

const TestResult = mongoose.model('TestResult', testSchema);

module.exports = TestResult;