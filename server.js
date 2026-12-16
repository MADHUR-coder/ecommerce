require('dotenv').config();

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const connectDB = require('./config/db');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';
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
    origin: FRONTEND_URL,
    credentials: true
}));
app.use(express.json({ limit: '4kb' }));

function credentialsMatch(candidate, configured) {
    const candidateHash = crypto.createHash('sha256').update(candidate).digest();
    const configuredHash = crypto.createHash('sha256').update(configured).digest();
    return crypto.timingSafeEqual(candidateHash, configuredHash);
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
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/'
    });
    res.json({ authenticated: false });
});

app.post('/api/admin/login', (req, res) => {
    const origin = req.get('origin');
    if (origin) {
        let allowedOrigin = false;
        try {
            allowedOrigin = new URL(origin).origin === new URL(FRONTEND_URL).origin
                || new URL(origin).host === req.get('host');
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
        sameSite: 'strict',
        secure: process.env.NODE_ENV === 'production',
        path: '/',
        maxAge: ADMIN_SESSION_TTL
    });
    return res.json({ authenticated: true, email: emailForSession });
});

app.use('/api', (req, res) => {
    res.status(404).json({ error: 'API route not found.' });
});

app.use((req, res, next) => {
    const isAdminRoute = req.path === '/admin' || req.path.startsWith('/admin/');
    if (!isAdminRoute) return next();

    const session = getAdminSession(req);
    if (req.path === '/admin/login' && session) {
        return res.redirect(302, '/admin/dashboard');
    }
    if (req.path !== '/admin/login' && !session) {
        return res.redirect(302, '/admin/login');
    }
    return next();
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
        }
    });
}

if (process.env.MONGO_URI) {
    connectDB().catch(error => {
        console.error('MongoDB connection failed:', error.message);
    });
} else {
    console.warn('MONGO_URI is not set; MongoDB connection was skipped.');
}

listen(PORT);
