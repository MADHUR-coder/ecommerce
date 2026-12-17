const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const bcryptRounds = 12;
const authCookieName = 'aura_auth_token';
const sessionDurationMs = 24 * 60 * 60 * 1000;
const rememberedDurationMs = 30 * sessionDurationMs;

function publicUser(user) {
    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
    };
}

function createToken(user, rememberMe = false) {
    return jwt.sign(
        { sub: user._id.toString(), role: user.role },
        process.env.JWT_SECRET,
        { expiresIn: rememberMe ? '30d' : '1d' }
    );
}

function setAuthCookie(res, token, rememberMe) {
    res.cookie(authCookieName, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/',
        ...(rememberMe ? { maxAge: rememberedDurationMs } : {})
    });
}

function validPassword(password) {
    return typeof password === 'string'
        && password.length >= 8
        && Buffer.byteLength(password, 'utf8') <= 72;
}

router.post('/register', async (req, res) => {
    const { name, email, password } = req.body || {};
    if (Object.prototype.hasOwnProperty.call(req.body || {}, 'role')) {
        return res.status(400).json({ error: 'Account roles are assigned by the server.' });
    }

    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (typeof name !== 'string' || !name.trim() || name.trim().length > 100) {
        return res.status(400).json({ error: 'A name between 1 and 100 characters is required.' });
    }
    if (normalizedEmail.length > 254 || !emailPattern.test(normalizedEmail)) {
        return res.status(400).json({ error: 'A valid email address is required.' });
    }
    if (!validPassword(password)) {
        return res.status(400).json({ error: 'Password must be at least 8 characters and no more than 72 UTF-8 bytes.' });
    }

    const passwordHash = await bcrypt.hash(password, bcryptRounds);
    try {
        const user = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password: passwordHash,
            role: 'customer'
        });
        const token = createToken(user, true);
        setAuthCookie(res, token, true);
        return res.status(201).json({
            user: publicUser(user)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }
        throw error;
    }
});

router.post('/login', async (req, res) => {
    const { email, password, rememberMe } = req.body || {};
    const normalizedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (!normalizedEmail || typeof password !== 'string' || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');
    if (!user || !(await bcrypt.compare(password, user.password))) {
        return res.status(401).json({ error: 'Email or password is incorrect.' });
    }

    const token = createToken(user, rememberMe === true);
    setAuthCookie(res, token, rememberMe === true);
    return res.json({ user: publicUser(user) });
});

router.get('/me', authenticate, (req, res) => {
    res.json({ user: publicUser(req.user) });
});

router.post('/logout', (req, res) => {
    res.clearCookie(authCookieName, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        path: '/'
    });
    return res.json({ success: true });
});

module.exports = router;
