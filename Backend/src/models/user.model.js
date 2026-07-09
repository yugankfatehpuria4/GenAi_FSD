const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: [true, "Username already exists"],
        required:true,
    },
    email: {
        type: String,
        required: [true, "Email is required"],
        unique: [true, "Accoutn already exists"],
    },
    password: {
        type: String,
        required: true
    }
});

const userModel = mongoose.model('User', userSchema);
module.exports = userModel;