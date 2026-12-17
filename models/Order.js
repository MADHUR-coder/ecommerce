const mongoose = require('mongoose');

const orderProductSchema = new mongoose.Schema({
    product: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Product',
        required: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        validate: {
            validator: Number.isInteger,
            message: 'Quantity must be a whole number.'
        }
    },
    priceAtPurchase: {
        type: Number,
        required: true,
        min: 0
    }
});

const shippingAddressSchema = new mongoose.Schema({
    recipientName: {
        type: String,
        required: true,
        trim: true
    },
    addressLine1: {
        type: String,
        required: true,
        trim: true
    },
    addressLine2: {
        type: String,
        trim: true
    },
    city: {
        type: String,
        required: true,
        trim: true
    },
    state: {
        type: String,
        required: true,
        trim: true
    },
    postalCode: {
        type: String,
        required: true,
        trim: true
    },
    country: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        trim: true
    }
}, { _id: false });

const orderSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    products: {
        type: [orderProductSchema],
        required: true,
        default: undefined,
        validate: {
            validator: products => Array.isArray(products) && products.length > 0,
            message: 'An order must contain at least one product.'
        }
    },
    shippingAddress: {
        type: shippingAddressSchema,
        required: true
    },
    subtotalAmount: {
        type: Number,
        min: 0,
        default: 0
    },
    shippingAmount: {
        type: Number,
        min: 0,
        default: 0
    },
    discountAmount: {
        type: Number,
        min: 0,
        default: 0
    },
    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },
    orderStatus: {
        type: String,
        enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
        default: 'pending'
    },
    paymentStatus: {
        type: String,
        enum: ['pending', 'paid', 'failed', 'refunded'],
        default: 'pending'
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.models.Order || mongoose.model('Order', orderSchema);
