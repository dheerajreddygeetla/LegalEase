const crypto = require('crypto');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const ApiError = require('../utils/ApiError');
const { verifyGoogleIdToken } = require('../services/googleAuthService');

const generateToken = (id, rememberMe = false) => {
    const expiresIn = rememberMe ? '30d' : '1d';
    return jwt.sign({ id }, env.JWT_SECRET, { expiresIn });
};

const publicUser = (user, rememberMe = false) => {
    const id = (user.id || user._id).toString();
    const token = generateToken(id, rememberMe);
    const userInfo = {
        _id: id,
        id,
        name: user.name,
        email: user.email,
        authProvider: user.authProvider || 'local',
        preferredLanguage: user.preferredLanguage || 'en',
    };

    return {
        _id: id,
        id,
        name: user.name,
        email: user.email,
        token,
        data: {
            user: userInfo,
            token,
        },
    };
};

// POST /api/auth/register
exports.register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
        throw ApiError.conflict('An account with this email already exists');
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        password: hashedPassword,
    });

    res.status(201).json({
        success: true,
        message: 'Account registered successfully',
        ...publicUser(user),
    });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
    const { email, password, rememberMe = false } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user) {
        throw ApiError.badRequest('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw ApiError.badRequest('Invalid email or password');
    }

    res.json({
        success: true,
        message: 'Login successful',
        ...publicUser(user, rememberMe),
    });
});

// POST /api/auth/google
exports.googleAuth = asyncHandler(async (req, res) => {
    const { idToken, rememberMe = false } = req.body;
    const { email, name } = await verifyGoogleIdToken(idToken);

    let user = await User.findOne({ email }).select('+password');

    if (!user) {
        const randomPassword = require('crypto').randomBytes(24).toString('hex');
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(randomPassword, salt);
        user = await User.create({
            name,
            email,
            password: hashedPassword,
            authProvider: 'google',
        });
    } else if (user.authProvider !== 'google') {
        if (!user.name && name) {
            user.name = name;
            await user.save();
        }
    }

    res.json({
        success: true,
        message: 'Google authentication successful',
        ...publicUser(user, rememberMe),
    });
});

// GET /api/auth/me
exports.getMe = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
        throw ApiError.notFound('User not found');
    }
    res.json({
        success: true,
        message: 'Profile retrieved successfully',
        data: user,
        user,
    });
});

// POST /api/auth/forgot-password
exports.forgotPassword = asyncHandler(async (req, res) => {
    const normalizedEmail = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (user) {
        const rawToken = crypto.randomBytes(32).toString('hex');
        user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
        user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
        await user.save();
    }

    // Always return a generic 200 response so callers cannot enumerate accounts.
    res.json({
        success: true,
        message: 'If an account with that email exists, password reset instructions have been processed.',
    });
});

// POST /api/auth/reset-password
exports.resetPassword = asyncHandler(async (req, res) => {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
        resetPasswordToken: hashedToken,
        resetPasswordExpires: { $gt: new Date() },
    }).select('+password +resetPasswordToken +resetPasswordExpires');

    if (!user) {
        throw ApiError.badRequest('Invalid or expired password reset token');
    }

    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    res.json({
        success: true,
        message: 'Password has been reset successfully',
    });
});

