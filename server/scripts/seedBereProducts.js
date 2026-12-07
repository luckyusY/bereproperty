import crypto from 'node:crypto';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Store from '../models/Store.js';
import Product from '../models/Product.js';
import { demoProducts } from '../../src/data.js';

dotenv.config();

// Adds the Bere 1 store and its sample listings. Safe to run again: existing listings are left as they are.
const SLUG = 'bere-1';
try {
  await mongoose.connect(process.env.MONGODB_URI);
  if (mongoose.connection.name !== 'bereproperty') throw new Error(`MONGODB_URI must select the bereproperty database (received ${mongoose.connection.name}).`);

  let store = await Store.findOne({ slug: SLUG });
  if (!store) {
    // The store needs an owner. This account gets a random password that is never shown, so nobody can sign in with it.
    const email = 'bere1.store@bereproperty.invalid';
    const owner = await User.findOne({ email }) || await User.create({ name: 'Bere 1', email, role: 'seller', phone: '+250 780 675 812', passwordHash: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12) });
    const { name, phone } = demoProducts[0].seller;
    store = await Store.create({ owner: owner._id, name, slug: SLUG, phone, province: 'Kigali City' });
  }

  let added = 0;
  // Newest listings are shown first, so insert in reverse to keep the catalogue order.
  for (const item of [...demoProducts].reverse()) {
    if (await Product.exists({ store: store._id, name: item.name })) continue;
    await Product.create({
      store: store._id, name: item.name, description: item.description, category: item.category, price: item.price, unit: item.unit, stock: item.stock,
      meta: item.meta, imageFocus: item.imageFocus, specs: item.specs, refundPolicy: item.refundPolicy,
      images: item.images.map(({ url }) => ({ url, publicId: `bereproperty/products/${url.split('/').pop()}` })),
    });
    added += 1;
  }
  await Promise.all([User.createIndexes(), Store.createIndexes(), Product.createIndexes()]);
  console.log(`Added ${added} listings. Bere 1 now has ${await Product.countDocuments({ store: store._id })}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
