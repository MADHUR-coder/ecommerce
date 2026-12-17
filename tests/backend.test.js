const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const authRoutes = require('../routes/auth');
const productRoutes = require('../routes/products');
const orderRoutes = require('../routes/orders');
const { requireAdmin } = require('../middleware/auth');

const app = express();
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use((error, req, res, next) => {
    res.status(500).json({ error: 'Unexpected test server error.' });
});

let server;
let baseUrl;

test.before(async () => {
    server = await new Promise(resolve => {
        const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close(error => error ? reject(error) : resolve());
        });
    }
});

async function request(path, options) {
    return fetch(`${baseUrl}${path}`, options);
}

test('customer profile endpoint requires a JWT', async () => {
    const response = await request('/api/auth/me');
    assert.equal(response.status, 401);
});

test('a valid JWT resolves the account without returning its password hash', async () => {
    const previousSecret = process.env.JWT_SECRET;
    const testSecret = 'test-secret-with-more-than-thirty-two-characters';
    const originalFindById = User.findById;
    process.env.JWT_SECRET = testSecret;
    User.findById = () => ({
        select: async () => ({
            _id: 'customer-id',
            name: 'Test Customer',
            email: 'customer@example.test',
            role: 'customer',
            createdAt: new Date('2026-01-01T00:00:00.000Z'),
            password: 'a-hash-that-must-not-be-returned'
        })
    });

    try {
        const token = jwt.sign({ sub: 'customer-id', role: 'customer' }, testSecret, { expiresIn: '1m' });
        const response = await request('/api/auth/me', {
            headers: { Authorization: `Bearer ${token}` }
        });
        assert.equal(response.status, 200);
        const body = await response.json();
        assert.equal(body.user.email, 'customer@example.test');
        assert.equal(Object.prototype.hasOwnProperty.call(body.user, 'password'), false);
    } finally {
        User.findById = originalFindById;
        if (previousSecret === undefined) delete process.env.JWT_SECRET;
        else process.env.JWT_SECRET = previousSecret;
    }
});

test('public registration rejects client-selected roles', async () => {
    const response = await request('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test Admin', email: 'admin@example.test', password: 'a-long-test-password', role: 'admin' })
    });
    assert.equal(response.status, 400);
});

test('product writes require admin authentication', async () => {
    const response = await request('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Test', description: 'Test', price: 1, category: 'Test', image: 'https://example.test/test.jpg', stock: 1 })
    });
    assert.equal(response.status, 401);
});

test('product lookup rejects malformed IDs before querying MongoDB', async () => {
    const response = await request('/api/products/not-an-object-id');
    assert.equal(response.status, 400);
});

test('order creation and admin order listing require authentication', async () => {
    const createResponse = await request('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: [], shippingAddress: {} })
    });
    const listResponse = await request('/api/orders');
    assert.equal(createResponse.status, 401);
    assert.equal(listResponse.status, 401);
});

test('existing admin sessions remain accepted by admin authorization middleware', () => {
    let authorized = false;
    const response = {
        status(statusCode) {
            this.statusCode = statusCode;
            return this;
        },
        json(body) {
            this.body = body;
            return this;
        }
    };

    requireAdmin({ legacyAdminSession: { email: 'admin@example.test' } }, response, () => {
        authorized = true;
    });

    assert.equal(authorized, true);
});

test('models apply safe defaults and validate sample data without a database connection', async () => {
    const rawPassword = 'test-password-123';
    const passwordHash = await bcrypt.hash(rawPassword, 4);
    const user = new User({
        name: 'Test Customer',
        email: 'CUSTOMER@example.test',
        password: passwordHash
    });
    await user.validate();
    assert.equal(user.email, 'customer@example.test');
    assert.equal(user.role, 'customer');
    assert.notEqual(user.password, rawPassword);
    assert.equal(await bcrypt.compare(rawPassword, user.password), true);

    const product = new Product({
        name: 'Sample Product',
        description: 'A sample catalog entry',
        price: 0.29,
        category: 'Test',
        image: 'https://example.test/product.jpg',
        stock: 5
    });
    await product.validate();

    const order = new Order({
        user: user._id,
        products: [{ product: product._id, quantity: 2, priceAtPurchase: product.price }],
        shippingAddress: {
            recipientName: user.name,
            addressLine1: '1 Test Street',
            city: 'Testville',
            state: 'Test State',
            postalCode: '12345',
            country: 'Testland'
        },
        totalAmount: 0.58
    });
    await order.validate();
    assert.equal(order.orderStatus, 'pending');
    assert.equal(order.paymentStatus, 'pending');
});
