import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import dotenv from 'dotenv';
import { initialProducts } from '../ecommerce/src/data/catalog.js';

const require = createRequire(import.meta.url);
const connectDB = require('../config/db');
const Product = require('../models/Product');
const mongoose = require('mongoose');
const rootDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outdatedSampleImages = {
    10: 'https://images.unsplash.com/photo-1567924675637-2eb1a22906d4?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
    11: 'https://images.unsplash.com/photo-1638202581699-db0b5034c4cc?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
};

dotenv.config({ path: path.join(rootDirectory, '.env') });

async function seedProducts() {
    try {
        await connectDB();

        let inserted = 0;
        let alreadyPresent = 0;
        let imagesRepaired = 0;

        for (const sample of initialProducts) {
            const result = await Product.updateOne(
                { name: sample.name },
                {
                    $setOnInsert: {
                        name: sample.name,
                        legacyId: sample.id,
                        description: sample.description,
                        price: sample.price,
                        oldPrice: sample.oldPrice,
                        category: sample.category,
                        image: sample.image,
                        stock: sample.stock,
                        rating: sample.rating,
                        reviews: sample.reviews
                    }
                },
                { upsert: true }
            );

            if (result.upsertedCount === 1) {
                inserted += 1;
            } else {
                alreadyPresent += 1;
                const outdatedImage = outdatedSampleImages[sample.id];
                if (outdatedImage) {
                    const repair = await Product.updateOne(
                        {
                            name: sample.name,
                            legacyId: sample.id,
                            image: outdatedImage
                        },
                        { $set: { image: sample.image } }
                    );
                    imagesRepaired += repair.modifiedCount;
                }
            }
        }

        console.log(`Product seed complete: ${inserted} inserted, ${alreadyPresent} already present, ${imagesRepaired} sample images repaired.`);
    } finally {
        await mongoose.disconnect();
    }
}

seedProducts()
    .catch(error => {
        console.error('Product seed failed:', error.message);
        process.exitCode = 1;
    });
