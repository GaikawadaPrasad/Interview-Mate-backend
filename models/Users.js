const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    currentStreak: {
        type: Number,
        default: 0
    }
})

const Users = mongoose.model('User', userSchema);
module.exports = Users; 