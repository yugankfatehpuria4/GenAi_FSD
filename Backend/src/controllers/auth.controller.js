const userModel = require('../models/user.model');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config/env');
const tokenBlacklistModel = require('../models/blacklist.model');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { authCookieOptions } = require('../utils/cookies');

function signToken(user) {
    return jwt.sign(
        { id: user._id, username: user.username },
        config.jwtSecret,
        { expiresIn: '1d' }
    );
}

const registerUserController = asyncHandler(async (req, res) => {
    const { username, email, password } = req.body;

    const isUserAlreadyExists = await userModel.findOne({ $or: [{ username }, { email }] });
    if (isUserAlreadyExists) {
        throw new ApiError(409, 'An account with that email or username already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userModel.create({ username, email, password: hashedPassword });

    const token = signToken(user);
    res.cookie('token', token, authCookieOptions());
    res.status(201).json({
        message: 'User registered successfully',
        user: { id: user._id, username: user.username, email: user.email },
    });
});

const loginUserController = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // password has `select: false` on the model, so pull it explicitly for comparison.
    const user = await userModel.findOne({ email }).select('+password');
    if (!user) {
        // Same message for missing user and bad password to avoid user enumeration.
        throw new ApiError(401, 'Invalid email or password');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
        throw new ApiError(401, 'Invalid email or password');
    }

    const token = signToken(user);
    res.cookie('token', token, authCookieOptions());
    res.status(200).json({
        message: 'User logged in successfully',
        user: { id: user._id, username: user.username, email: user.email },
    });
});

const logoutUserController = asyncHandler(async (req, res) => {
    const token = req.cookies.token;
    if (token) {
        await tokenBlacklistModel.create({ token });
    }
    res.clearCookie('token', authCookieOptions());
    res.status(200).json({ message: 'User logged out successfully' });
});

const getMeController = asyncHandler(async (req, res) => {
    const user = await userModel.findById(req.user.id);
    if (!user) {
        throw new ApiError(404, 'User not found');
    }
    res.status(200).json({
        message: 'User fetched successfully',
        user: { id: user._id, username: user.username, email: user.email },
    });
});

module.exports = { registerUserController, loginUserController, logoutUserController, getMeController };
