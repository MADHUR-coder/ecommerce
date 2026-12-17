const express = require('express');
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');
const {
    authenticate,
    authenticateIfPresent,
    requireAdmin,
    requireCustomer
} = require('../middleware/auth');

const router = express.Router();
const orderStatuses = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const addressFields = [
    'recipientName',
    'addressLine1',
    'addressLine2',
    'city',
    'state',
    'postalCode',
    'country',
    'phone'
];

function requestError(statusCode, message) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function parseOrderRequest(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body) || !Array.isArray(body.items)) {
        return { error: 'An items array is required.' };
    }
    if (body.items.length < 1 || body.items.length > 50) {
        return { error: 'An order must contain between 1 and 50 items.' };
    }
    if (!body.shippingAddress || typeof body.shippingAddress !== 'object' || Array.isArray(body.shippingAddress)) {
        return { error: 'A shipping address is required.' };
    }
    const shippingMethod = body.shippingMethod || 'standard';
    if (!['standard', 'express'].includes(shippingMethod)) {
        return { error: 'Shipping method must be standard or express.' };
    }

    const quantities = new Map();
    for (const item of body.items) {
        if (!item || typeof item !== 'object' || !mongoose.isValidObjectId(item.productId)) {
            return { error: 'Each item must contain a valid productId.' };
        }
        if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 100) {
            return { error: 'Item quantities must be whole numbers between 1 and 100.' };
        }
        const productId = item.productId.toString().toLowerCase();
        quantities.set(productId, (quantities.get(productId) || 0) + item.quantity);
        if (quantities.get(productId) > 100) {
            return { error: 'The total quantity of a product cannot exceed 100.' };
        }
    }

    const shippingAddress = {};
    for (const field of addressFields) {
        if (body.shippingAddress[field] !== undefined) {
            if (typeof body.shippingAddress[field] !== 'string') {
                return { error: `Shipping address ${field} must be a string.` };
            }
            shippingAddress[field] = body.shippingAddress[field].trim();
        }
    }

    return { quantities, shippingAddress, shippingMethod };
}

function parsePagination(query) {
    const page = Number(query.page || 1);
    const limit = Number(query.limit || 20);
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000
        || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        return null;
    }
    return { page, limit };
}

router.post('/', authenticate, requireCustomer, async (req, res) => {
    const parsed = parseOrderRequest(req.body);
    if (parsed.error) return res.status(400).json({ error: parsed.error });

    const productIds = [...parsed.quantities.keys()];
    const session = await mongoose.startSession();
    let order;
    try {
        await session.withTransaction(async () => {
            const products = await Product.find({ _id: { $in: productIds } }).session(session);
            if (products.length !== productIds.length) {
                throw requestError(404, 'One or more products were not found.');
            }
            const productsById = new Map(products.map(product => [product._id.toString(), product]));
            const orderProducts = [];
            let subtotalCents = 0;

            for (const [productId, quantity] of parsed.quantities) {
                const product = productsById.get(productId);
                const stockUpdate = await Product.updateOne(
                    { _id: product._id, stock: { $gte: quantity } },
                    { $inc: { stock: -quantity } },
                    { session }
                );
                if (stockUpdate.modifiedCount !== 1) {
                    throw requestError(409, `Not enough stock for ${product.name}.`);
                }

                const priceInCents = Math.round(product.price * 100);
                subtotalCents += priceInCents * quantity;
                orderProducts.push({
                    product: product._id,
                    quantity,
                    priceAtPurchase: priceInCents / 100
                });
            }

            const shippingCents = parsed.shippingMethod === 'express'
                ? 2500
                : (subtotalCents > 10000 ? 0 : 1000);
            const discountCents = subtotalCents > 20000
                ? Math.round(subtotalCents * 0.05)
                : 0;
            const [createdOrder] = await Order.create([{
                user: req.user._id,
                products: orderProducts,
                shippingAddress: parsed.shippingAddress,
                subtotalAmount: subtotalCents / 100,
                shippingAmount: shippingCents / 100,
                discountAmount: discountCents / 100,
                totalAmount: (subtotalCents + shippingCents - discountCents) / 100
            }], { session });
            order = createdOrder;
        });
    } finally {
        await session.endSession();
    }

    return res.status(201).json({ order });
});

router.get('/my-orders', authenticate, requireCustomer, async (req, res) => {
    const pagination = parsePagination(req.query);
    if (!pagination) {
        return res.status(400).json({ error: 'Page must be positive and limit must be between 1 and 100.' });
    }

    const filters = { user: req.user._id };
    const [orders, total] = await Promise.all([
        Order.find(filters)
            .sort({ createdAt: -1 })
            .skip((pagination.page - 1) * pagination.limit)
            .limit(pagination.limit)
            .populate('products.product', 'name image')
            .lean(),
        Order.countDocuments(filters)
    ]);
    return res.json({
        orders,
        pagination: {
            ...pagination,
            total,
            pages: Math.ceil(total / pagination.limit)
        }
    });
});

router.get('/summary', authenticateIfPresent, requireAdmin, async (req, res) => {
    const [summary] = await Order.aggregate([
        {
            $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                pendingOrders: {
                    $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] }
                },
                totalOrderValue: { $sum: '$totalAmount' },
                paidOrderValue: {
                    $sum: { $cond: [{ $eq: ['$paymentStatus', 'paid'] }, '$totalAmount', 0] }
                }
            }
        },
        { $project: { _id: 0, totalOrders: 1, pendingOrders: 1, totalOrderValue: 1, paidOrderValue: 1 } }
    ]);

    return res.json({
        summary: summary || { totalOrders: 0, pendingOrders: 0, totalOrderValue: 0, paidOrderValue: 0 }
    });
});

router.get('/', authenticateIfPresent, requireAdmin, async (req, res) => {
    const pagination = parsePagination(req.query);
    if (!pagination) {
        return res.status(400).json({ error: 'Page must be positive and limit must be between 1 and 100.' });
    }

    const [orders, total] = await Promise.all([
        Order.find()
            .sort({ createdAt: -1 })
            .skip((pagination.page - 1) * pagination.limit)
            .limit(pagination.limit)
            .populate('user', 'name email')
            .populate('products.product', 'name image')
            .lean(),
        Order.countDocuments()
    ]);
    return res.json({
        orders,
        pagination: {
            ...pagination,
            total,
            pages: Math.ceil(total / pagination.limit)
        }
    });
});

router.get('/:id', authenticateIfPresent, async (req, res) => {
    const isAdmin = req.user?.role === 'admin' || Boolean(req.legacyAdminSession);
    if (!req.user && !req.legacyAdminSession) {
        return res.status(401).json({ error: 'Authentication is required.' });
    }
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Order ID is invalid.' });
    }
    const order = await Order.findById(req.params.id)
        .populate('user', 'name email')
        .populate('products.product', 'name image')
        .lean();
    if (!order) return res.status(404).json({ error: 'Order not found.' });

    const ownerId = order.user?._id;
    if (!isAdmin && (!ownerId || ownerId.toString() !== req.user._id.toString())) {
        return res.status(404).json({ error: 'Order not found.' });
    }
    return res.json({ order });
});

router.put('/:id/status', authenticateIfPresent, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Order ID is invalid.' });
    }
    const status = req.body && req.body.orderStatus;
    if (!orderStatuses.includes(status)) {
        return res.status(400).json({ error: `Order status must be one of: ${orderStatuses.join(', ')}.` });
    }

    const order = await Order.findByIdAndUpdate(
        req.params.id,
        { orderStatus: status },
        { new: true, runValidators: true }
    )
        .populate('user', 'name email')
        .populate('products.product', 'name image');
    if (!order) return res.status(404).json({ error: 'Order not found.' });
    return res.json({ order });
});

module.exports = router;
