const mongoose = require('mongoose');
const userSchema = new mongoose.Schema({
    username: {
        type: String,
        unique: true,
        required: true,
    },
    email: {
        type: String,
        required: [true, 'Email is required'],
        unique: true,
        lowercase: true,
    },
    password: {
        type: String,
        required: true,
        // Never return the hash by default; must be explicitly selected for login.
        select: false,
    },
}, {
    timestamps: true,
});

const userModel = mongoose.model('User', userSchema);
module.exports = userModel;
