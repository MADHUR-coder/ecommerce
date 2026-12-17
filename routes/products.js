const express = require('express');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const { authenticateIfPresent, requireAdmin } = require('../middleware/auth');

const router = express.Router();
const productFields = ['name', 'description', 'price', 'oldPrice', 'category', 'image', 'stock'];
const sortOptions = {
    featured: { createdAt: 1, _id: 1 },
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    name_asc: { name: 1 }
};

function readProductInput(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return { error: 'A product object is required.' };
    }

    const extraFields = Object.keys(body).filter(field => !productFields.includes(field));
    if (extraFields.length) {
        return { error: `Unexpected product field: ${extraFields[0]}.` };
    }

    const values = {};
    for (const field of ['name', 'description', 'category', 'image']) {
        if (typeof body[field] !== 'string' || !body[field].trim()) {
            return { error: `${field} is required.` };
        }
        values[field] = body[field].trim();
    }

    if (values.name.length > 200) return { error: 'Product name cannot exceed 200 characters.' };
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price < 0.01) {
        return { error: 'Price must be a positive number.' };
    }
    if (Math.abs(body.price * 100 - Math.round(body.price * 100)) > 1e-8) {
        return { error: 'Price can have no more than two decimal places.' };
    }
    if (body.oldPrice === null || body.oldPrice === undefined || body.oldPrice === '') {
        values.oldPrice = null;
    } else {
        if (typeof body.oldPrice !== 'number' || !Number.isFinite(body.oldPrice) || body.oldPrice <= body.price) {
            return { error: 'Previous price must be greater than the current price.' };
        }
        values.oldPrice = body.oldPrice;
    }
    if (!Number.isInteger(body.stock) || body.stock < 0) {
        return { error: 'Stock must be a nonnegative whole number.' };
    }

    values.price = body.price;
    values.stock = body.stock;
    return { values };
}

function duplicateProductError(error) {
    return error.code === 11000;
}

router.get('/', async (req, res) => {
    const search = req.query.search || '';
    const category = req.query.category || '';
    const sort = req.query.sort || 'newest';
    const page = Number(req.query.page || 1);
    const limit = Number(req.query.limit || 20);

    if (typeof search !== 'string' || search.length > 100) {
        return res.status(400).json({ error: 'Search must be 100 characters or fewer.' });
    }
    if (typeof category !== 'string' || category.length > 100) {
        return res.status(400).json({ error: 'Category must be 100 characters or fewer.' });
    }
    if (!Object.prototype.hasOwnProperty.call(sortOptions, sort)) {
        return res.status(400).json({ error: 'Sort must be featured, newest, price_asc, price_desc, or name_asc.' });
    }
    if (!Number.isSafeInteger(page) || page < 1 || page > 1000000
        || !Number.isInteger(limit) || limit < 1 || limit > 100) {
        return res.status(400).json({ error: 'Page must be positive and limit must be between 1 and 100.' });
    }

    const filters = {};
    if (category.trim()) filters.category = category.trim();
    const minPrice = req.query.minPrice === undefined ? undefined : Number(req.query.minPrice);
    const maxPrice = req.query.maxPrice === undefined ? undefined : Number(req.query.maxPrice);
    if ((minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0))
        || (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))
        || (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice)) {
        return res.status(400).json({ error: 'Price range must contain valid nonnegative values with minimum no greater than maximum.' });
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
        filters.price = {};
        if (minPrice !== undefined) filters.price.$gte = minPrice;
        if (maxPrice !== undefined) filters.price.$lte = maxPrice;
    }
    if (search.trim()) {
        const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filters.$or = [
            { name: { $regex: escapedSearch, $options: 'i' } },
            { description: { $regex: escapedSearch, $options: 'i' } }
        ];
    }

    const [products, total] = await Promise.all([
        Product.find(filters)
            .sort(sortOptions[sort])
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        Product.countDocuments(filters)
    ]);

    return res.json({
        products,
        pagination: {
            page,
            limit,
            total,
            pages: Math.ceil(total / limit)
        }
    });
});

router.get('/:id', async (req, res) => {
    let product;
    if (mongoose.isValidObjectId(req.params.id)) {
        product = await Product.findById(req.params.id).lean();
    } else if (/^\d+$/.test(req.params.id) && Number.isSafeInteger(Number(req.params.id))) {
        product = await Product.findOne({ legacyId: Number(req.params.id) }).lean();
    } else {
        return res.status(400).json({ error: 'Product ID is invalid.' });
    }
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    return res.json({ product });
});

router.post('/', authenticateIfPresent, requireAdmin, async (req, res) => {
    const { values, error } = readProductInput(req.body);
    if (error) return res.status(400).json({ error });

    try {
        const product = await Product.create(values);
        return res.status(201).json({ product });
    } catch (saveError) {
        if (duplicateProductError(saveError)) {
            return res.status(409).json({ error: 'A product with this name already exists.' });
        }
        throw saveError;
    }
});

router.put('/:id', authenticateIfPresent, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Product ID is invalid.' });
    }
    const { values, error } = readProductInput(req.body);
    if (error) return res.status(400).json({ error });

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    Object.assign(product, values);

    try {
        await product.save();
        return res.json({ product });
    } catch (saveError) {
        if (duplicateProductError(saveError)) {
            return res.status(409).json({ error: 'A product with this name already exists.' });
        }
        throw saveError;
    }
});

router.delete('/:id', authenticateIfPresent, requireAdmin, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: 'Product ID is invalid.' });
    }
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ error: 'Product not found.' });
    return res.status(204).end();
});

module.exports = router;
