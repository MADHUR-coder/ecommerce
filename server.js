const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const connectDB = require('./config/db');
const User = require('./models/User');
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
const allowedFrontendOrigins = new Set([
    FRONTEND_URL,
    ...(process.env.FRONTEND_URLS || '').split(',').map(origin => origin.trim())
].filter(Boolean));
const publicDir = path.join(__dirname, 'ecommerce');
const buildDir = path.join(publicDir, 'dist');

const ADMIN_SESSION_COOKIE = 'aura_admin_session';
const ADMIN_SESSION_TTL = 8 * 60 * 60 * 1000;
const ADMIN_LOGIN_WINDOW = 15 * 60 * 1000;
const ADMIN_LOGIN_LIMIT = 5;
const adminSessions = new Map();
const adminLoginAttempts = new Map();

app.disable('x-powered-by');
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
});
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedFrontendOrigins.has(origin)) return callback(null, true);
        const error = new Error('Origin is not allowed by CORS.');
        error.statusCode = 403;
        return callback(error);
    },
    credentials: true
}));
app.use(express.json({ limit: '4kb' }));
app.use('/api', (req, res, next) => {
    const origin = req.get('origin');
    const changesData = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method);
    if (changesData && origin && !allowedFrontendOrigins.has(origin)) {
        return res.status(403).json({ error: 'Request origin is not allowed.' });
    }
    return next();
});

function credentialsMatch(candidate, configured) {
    const candidateHash = crypto.createHash('sha256').update(candidate).digest();
    const configuredHash = crypto.createHash('sha256').update(configured).digest();
    return crypto.timingSafeEqual(candidateHash, configuredHash);
}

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

async function hasAdminAccess(req) {
    if (getAdminSession(req)) return true;

    const token = getCookie(req, 'aura_auth_token');
    if (!token) return false;

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
        if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
            return false;
        }
        throw error;
    }

    if (!payload.sub) return false;
    const user = await User.findById(payload.sub).select('role');
    return user?.role === 'admin';
}

function getAdminSession(req) {
    const cookie = (req.headers.cookie || '')
        .split(';')
        .map(part => part.trim())
        .find(part => part.startsWith(`${ADMIN_SESSION_COOKIE}=`));
    const token = cookie ? cookie.slice(ADMIN_SESSION_COOKIE.length + 1) : '';
    const session = token ? adminSessions.get(token) : null;
    if (!session || session.expiresAt <= Date.now()) {
        if (token && session) adminSessions.delete(token);
        return null;
    }
    return session;
}

app.get('/api/health', (req, res) => {
    res.json({ success: true, message: 'Aura backend is running.' });
});

app.get('/api/ready', (req, res) => {
    const databaseReady = mongoose.connection.readyState === 1;
    res.status(databaseReady ? 200 : 503).json({
        ready: databaseReady,
        database: databaseReady ? 'connected' : 'disconnected'
    });
});

app.get('/api/admin/session', (req, res) => {
    const session = getAdminSession(req);
    res.json({
        authenticated: Boolean(session),
        ...(session ? { email: session.email } : {})
    });
});

app.delete('/api/admin/session', (req, res) => {
    const session = getAdminSession(req);
    if (session) {
        for (const [token, storedSession] of adminSessions) {
            if (storedSession === session) adminSessions.delete(token);
        }
    }

    res.clearCookie(ADMIN_SESSION_COOKIE, {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/'
    });
    res.json({ authenticated: false });
});

app.post('/api/admin/login', (req, res) => {
    const origin = req.get('origin');
    if (origin) {
        let allowedOrigin = allowedFrontendOrigins.has(origin);
        try {
            allowedOrigin = allowedOrigin || new URL(origin).host === req.get('host');
        } catch {
            allowedOrigin = false;
        }
        if (!allowedOrigin) {
            return res.status(403).json({ error: 'Cross-origin login requests are not allowed.' });
        }
    }

    const now = Date.now();
    for (const [address, attempt] of adminLoginAttempts) {
        if (now - attempt.startedAt > ADMIN_LOGIN_WINDOW) adminLoginAttempts.delete(address);
    }

    const address = req.socket.remoteAddress || 'unknown';
    const attempt = adminLoginAttempts.get(address);
    if (attempt && attempt.count >= ADMIN_LOGIN_LIMIT && now - attempt.startedAt < ADMIN_LOGIN_WINDOW) {
        return res.status(429).json({ error: 'Too many login attempts. Please wait 15 minutes and try again.' });
    }

    if (!process.env.ADMIN_EMAIL || !process.env.ADMIN_PASSWORD) {
        return res.status(503).json({
            error: 'Admin sign-in is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD on the server, then restart it.'
        });
    }

    const email = typeof req.body?.email === 'string'
        ? req.body.email.trim()
        : (typeof req.body?.username === 'string' ? req.body.username.trim() : '');
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const valid = email.length <= 254 && password.length > 0 && password.length <= 1024
        && credentialsMatch(email.toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase())
        && credentialsMatch(password, process.env.ADMIN_PASSWORD);

    if (!valid) {
        const current = adminLoginAttempts.get(address);
        adminLoginAttempts.set(address, {
            startedAt: current && now - current.startedAt < ADMIN_LOGIN_WINDOW ? current.startedAt : now,
            count: current && now - current.startedAt < ADMIN_LOGIN_WINDOW ? current.count + 1 : 1
        });
        return res.status(401).json({ error: 'The email or password is incorrect.' });
    }

    adminLoginAttempts.delete(address);
    const token = crypto.randomBytes(32).toString('hex');
    const emailForSession = process.env.ADMIN_EMAIL.trim();
    adminSessions.set(token, {
        email: emailForSession,
        expiresAt: Date.now() + ADMIN_SESSION_TTL
    });
    res.cookie(ADMIN_SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: ADMIN_SESSION_TTL
    });
    return res.json({ authenticated: true, email: emailForSession });
});

app.use('/api', (req, res, next) => {
    const session = getAdminSession(req);
    if (session) req.legacyAdminSession = session;
    next();
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);

app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found.' });
});

app.use(async (req, res, next) => {
    const isAdminRoute = req.path === '/admin' || req.path.startsWith('/admin/');
    if (!isAdminRoute) return next();

    try {
        const authenticated = await hasAdminAccess(req);
        if (req.path === '/admin/login' && authenticated) {
            return res.redirect(302, '/admin/dashboard');
        }
        if (req.path !== '/admin/login' && !authenticated) {
            return res.redirect(302, '/admin/login');
        }
        return next();
    } catch (error) {
        return next(error);
    }
});

app.use((req, res, next) => {
    const legacyRoutes = {
        '/index.html': '/',
        '/products.html': '/products',
        '/product.html': '/products',
        '/cart.html': '/cart',
        '/checkout.html': '/checkout',
        '/order-success.html': '/order-success',
        '/wishlist.html': '/wishlist',
        '/login.html': '/login',
        '/register.html': '/register',
        '/admin-login.html': '/admin/login',
        '/admin.html': '/admin/dashboard'
    };
    const target = legacyRoutes[req.path];
    if (!target) return next();

    if (req.path === '/product.html') {
        const productId = req.query.id;
        return res.redirect(302, productId ? `/products/${encodeURIComponent(productId)}` : '/products');
    }
    if (req.path === '/products.html') {
        const category = req.query.category;
        return res.redirect(302, category ? `/products?category=${encodeURIComponent(category)}` : '/products');
    }

    const query = new URLSearchParams(req.query).toString();
    return res.redirect(302, `${target}${query ? `?${query}` : ''}`);
});

if (fs.existsSync(buildDir)) app.use(express.static(buildDir));
app.use(express.static(publicDir));

app.use((req, res) => {
    const builtEntry = path.join(buildDir, 'index.html');
    if (req.method === 'GET' && fs.existsSync(builtEntry)) {
        return res.sendFile(builtEntry);
    }
    return res.status(404).type('html').send('<h1>404 — Page Not Found</h1>');
});

app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Request body is too large.' });
    }
    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return res.status(400).json({ error: 'Request body must be valid JSON.' });
    }
    if (error.code === 11000) {
        return res.status(409).json({ error: 'A record with the same unique value already exists.' });
    }
    if (error.name === 'ValidationError') {
        const messages = Object.values(error.errors).map(validationError => validationError.message);
        return res.status(400).json({ error: messages.join(' ') });
    }
    if (error.name === 'CastError') {
        return res.status(400).json({ error: 'A supplied ID or field value is invalid.' });
    }
    if (Number.isInteger(error.statusCode) && error.statusCode >= 400 && error.statusCode < 600) {
        return res.status(error.statusCode).json({ error: error.message });
    }

    console.error('Request error:', error);
    return res.status(500).json({ error: 'Internal server error.' });
});

function listen(port) {
    const server = app.listen(port, () => {
        console.log(`Aura backend is running at http://localhost:${port}`);
    });
    server.on('error', error => {
        if (error.code === 'EADDRINUSE') {
            console.log(`Port ${port} is in use, trying ${port + 1}...`);
            listen(port + 1);
        } else {
            console.error('Server error:', error);
            process.exitCode = 1;
        }
    });
}

async function startServer() {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.trim().length < 32) {
        throw new Error('JWT_SECRET must be set to a secret of at least 32 characters.');
    }
    await connectDB();
    listen(PORT);
}

startServer().catch(error => {
    console.error('Backend startup failed:', error.message);
    process.exitCode = 1;
});
