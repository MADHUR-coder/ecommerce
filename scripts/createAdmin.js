const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const bcrypt = require('bcryptjs');
const connectDB = require('../config/db');
const User = require('../models/User');
const mongoose = require('mongoose');

async function createFirstAdmin() {
    const name = process.env.BOOTSTRAP_ADMIN_NAME || 'Aura Administrator';
    const email = (process.env.BOOTSTRAP_ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD || '';

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error('Set a valid BOOTSTRAP_ADMIN_EMAIL for this command.');
    }
    if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
        throw new Error('Bootstrap password must be at least 12 characters and no more than 72 UTF-8 bytes.');
    }

    await connectDB();
    try {
        if (await User.exists({ role: 'admin' })) {
            throw new Error('An admin account already exists; refusing to create another bootstrap admin.');
        }
        if (await User.exists({ email })) {
            throw new Error('An account already uses this email; choose a different bootstrap admin email.');
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const admin = await User.create({ name, email, password: passwordHash, role: 'admin' });
        console.log(`Created the first admin account for ${admin.email}. The password is stored as a bcrypt hash.`);
    } finally {
        await mongoose.disconnect();
    }
}

createFirstAdmin().catch(error => {
    console.error('Admin bootstrap failed:', error.message);
    process.exitCode = 1;
});
