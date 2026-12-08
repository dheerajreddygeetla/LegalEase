const express = require('express');
const router = express.Router();
const { register, login, googleAuth, getMe, forgotPassword, resetPassword } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter, sensitiveLimiter } = require('../middleware/rateLimiter');
const { registerRules, loginRules, googleAuthRules, forgotPasswordRules, resetPasswordRules } = require('../middleware/validators');

router.post('/register', authLimiter, registerRules, register);
router.post('/login', authLimiter, loginRules, login);
router.post('/google', authLimiter, googleAuthRules, googleAuth);
router.get('/me', protect, getMe);

// Sensitive operations with stricter rate limiting
router.post('/forgot-password', sensitiveLimiter, forgotPasswordRules, forgotPassword);
router.post('/reset-password', sensitiveLimiter, resetPasswordRules, resetPassword);

module.exports = router;
