const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getCookie(req, name) {
    const cookie = (req.headers.cookie || '')
        .split(';')
        .map(part => part.trim())
        .find(part => part.startsWith(`${name}=`));
    if (!cookie) return '';
    try {
        return decodeURIComponent(cookie.slice(name.length + 1));
    } catch {
        return '';
    }
}

async function authenticate(req, res, next) {
    const authorization = req.get('authorization') || '';
    const match = authorization.match(/^Bearer\s+(.+)$/i);
    const token = match ? match[1] : getCookie(req, 'aura_auth_token');
    if (!token) {
        return res.status(401).json({ error: 'Authentication is required.' });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (!payload.sub) {
            return res.status(401).json({ error: 'The authentication token is invalid.' });
        }

        const user = await User.findById(payload.sub).select('name email role createdAt');
        if (!user) {
            return res.status(401).json({ error: 'The account for this token no longer exists.' });
        }

        req.user = user;
        return next();
    } catch (error) {
        if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
            return res.status(401).json({ error: 'The authentication token is invalid or expired.' });
        }
        return next(error);
    }
}

function authenticateIfPresent(req, res, next) {
    if (!req.get('authorization') && !getCookie(req, 'aura_auth_token')) return next();
    return authenticate(req, res, next);
}

function requireAdmin(req, res, next) {
    if (req.user) {
        if (req.user.role === 'admin') return next();
        if (req.legacyAdminSession) return next();
        return res.status(403).json({ error: 'Administrator access is required.' });
    }

    if (req.legacyAdminSession) return next();
    return res.status(401).json({ error: 'Administrator authentication is required.' });
}

function requireCustomer(req, res, next) {
    if (!req.user) {
        return res.status(401).json({ error: 'Authentication is required.' });
    }
    if (req.user.role !== 'customer') {
        return res.status(403).json({ error: 'This action is available to customer accounts only.' });
    }
    return next();
}

module.exports = { authenticate, authenticateIfPresent, requireAdmin, requireCustomer, getCookie };
