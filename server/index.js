import crypto from 'node:crypto';
import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';
import dotenv from 'dotenv';
import rateLimit from 'express-rate-limit';
import Banner, { bannerColours } from './models/Banner.js';
import AdminAudit from './models/AdminAudit.js';
import Ask from './models/Ask.js';
import Popup, { popupChoices } from './models/Popup.js';
import Setting from './models/Setting.js';
import Ad, { adKinds, adPaints, adPlaces, adSpeeds } from './models/Ad.js';
import Product from './models/Product.js';
import User from './models/User.js';
import Store from './models/Store.js';
import Order from './models/Order.js';
import Cart from './models/Cart.js';
import { buyerFacts, priceChange } from './facts.js';
import { productPreview } from './linkPreview.js';

dotenv.config();
const app = express();
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);
const port = Number(process.env.PORT || 5000);
const categories = ['Building Materials', 'Cloth', 'Decorations', 'Electrical & Lighting', 'Electronics & Telecom', 'Finishing Materials', 'Furniture & Fixtures', 'Garden & Landscaping', 'HVAC & Ventilation', 'Other', 'Plumbing & Water', 'Tools & Equipment', 'Automotive & Machinery'];
const isVercel = Boolean(process.env.VERCEL);
const vercelOrigin = process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
const configuredOrigin = new URL(process.env.CLIENT_ORIGIN || vercelOrigin || 'http://localhost:5173').origin;
// A localhost CLIENT_ORIGIN copied from .env must not lock administrators out of the deployed site.
const isLocalOrigin = origin => ['localhost', '127.0.0.1'].includes(new URL(origin).hostname);
const allowedOrigins = [...new Set([configuredOrigin, vercelOrigin].filter(origin => origin && !(isVercel && isLocalOrigin(origin))))];
const cookieName = 'bereproperty_session';
const isCloudinaryReady = Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET);

app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

let connection;
const connectDatabase = () => {
  connection ||= mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 }).then(() => {
    if (mongoose.connection.name !== 'bereproperty') throw new Error(`MONGODB_URI must select the bereproperty database (received ${mongoose.connection.name}).`);
  }).catch(async error => {
    connection = undefined;
    await mongoose.disconnect();
    throw error;
  });
  return connection;
};
// Serverless functions have no startup step, so the first request on each instance opens the connection.
if (isVercel) app.use(async (_req, res, next) => {
  const missing = ['MONGODB_URI', 'JWT_SECRET'].filter(name => !process.env[name]);
  if (missing.length) return res.status(503).json({ error: `The API is not configured. Missing: ${missing.join(', ')}` });
  try { await connectDatabase(); next(); }
  catch (error) { console.error('MongoDB connection failed:', error.message); res.status(503).json({ error: 'The database is unavailable' }); }
});

if (isCloudinaryReady) {
  cloudinary.config({ cloud_name: process.env.CLOUDINARY_CLOUD_NAME, api_key: process.env.CLOUDINARY_API_KEY, api_secret: process.env.CLOUDINARY_API_SECRET, secure: true });
}
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8 * 1024 * 1024 } });
const uploadImage = buffer => new Promise((resolve, reject) => {
  cloudinary.uploader.upload_stream({ folder: 'bereproperty/products', allowed_formats: ['jpg', 'jpeg', 'png', 'webp'], transformation: [{ width: 1400, height: 1200, crop: 'limit', quality: 'auto' }] }, (error, result) => error ? reject(error) : resolve(result)).end(buffer);
});

const publicUser = user => ({ id: user._id, name: user.name, email: user.email, role: user.role, phone: user.phone });
const tokenFor = user => jwt.sign({ sub: user._id.toString(), role: user.role, version: user.sessionVersion || 0 }, process.env.JWT_SECRET, { expiresIn: '7d' });
const setSession = (res, user) => res.cookie(cookieName, tokenFor(user), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.COOKIE_SAME_SITE || 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' });
const auth = async (req, res, next) => {
  try {
    const token = req.cookies[cookieName];
    if (!token) return res.status(401).json({ error: 'Sign in is required' });
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(payload.sub);
    if (!user || user.isActive === false) return res.status(401).json({ error: 'This account is unavailable. Contact BereProperty support.' });
    if ((payload.version || 0) !== (user.sessionVersion || 0)) return res.status(401).json({ error: 'Please sign in again' });
    req.user = user;
    next();
  } catch { res.status(401).json({ error: 'Please sign in again' }); }
};
const role = expected => (req, res, next) => req.user?.role === expected ? next() : res.status(403).json({ error: `${expected} account required` });
const authRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, skipSuccessfulRequests: true, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many sign-in attempts. Please try again later.' } });
const adminMutationRateLimit = rateLimit({ windowMs: 60 * 1000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many administrative changes. Please slow down.' } });
const askRateLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 40, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please try again later.' } });
const adminOnly = [auth, role('admin')];
// A browser sets Origin itself, so one that matches the host serving this request is the website, on any domain.
const isSameSite = req => [`https://${req.get('host')}`, ...(isVercel ? [] : [`http://${req.get('host')}`])].includes(req.get('origin'));
const adminOriginCheck = (req, res, next) => allowedOrigins.includes(req.get('origin')) || isSameSite(req) ? next() : res.status(403).json({ error: 'Administrative changes must come from the BereProperty website.' });
const sellerStore = async (req, res, next) => {
  const store = await Store.findOne({ owner: req.user._id, isActive: true });
  if (!store) return res.status(404).json({ error: 'Seller store not found' });
  req.store = store;
  next();
};
// How many visitors asked, and when prices changed, stay on the server. Buyers get the facts worked out from them.
const productCard = ({ asked, askedAt, wasPrice, cutAt, priceSince, ...p }) => ({ ...p, ...buyerFacts({ price: p.price, wasPrice, cutAt, asked, askedAt }), id: p._id, store: p.store, seller: p.store && typeof p.store === 'object' ? { name: p.store.name, slug: p.store.slug, province: p.store.province, district: p.store.district, phone: p.store.phone, verified: p.store.verified } : undefined, image: p.images?.[0]?.url || '' });
const isPhone = value => /^\d{9,15}$/.test(String(value ?? '').replace(/[\s()+.-]/g, ''));
const slugify = value => value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'bereproperty-api', database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected', uploads: isCloudinaryReady ? 'configured' : 'not-configured' }));
app.get('/api/categories', (_req, res) => res.json({ items: categories }));
const findPublicProduct = async id => {
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Product.findOne({ _id: id, isActive: true }).populate({ path: 'store', select: 'name slug province district phone verified', match: { isActive: true } }).lean();
  return doc?.store ? doc : null;
};
// Sent when a buyer opens WhatsApp to ask about these products. Each visitor counts once for each product.
app.post('/api/products/asked', askRateLimit, async (req, res) => {
  const ids = [...new Set((Array.isArray(req.body.ids) ? req.body.ids : []).map(String).filter(id => mongoose.isValidObjectId(id)))].slice(0, 20);
  const visitor = `${req.ip}|${req.get('user-agent') || ''}`;
  try {
    const products = ids.length ? await Product.find({ _id: { $in: ids }, isActive: true }).distinct('_id') : [];
    await Promise.all(products.map(async product => {
      const _id = crypto.createHmac('sha256', process.env.JWT_SECRET).update(`${product}|${visitor}`).digest('base64url');
      try { await Ask.create({ _id, product }); } catch (error) { if (error.code === 11000) return; throw error; }
      await Product.updateOne({ _id: product }, { asked: await Ask.countDocuments({ product }), askedAt: new Date() }, { timestamps: false });
    }));
    res.status(204).end();
  } catch { res.status(500).json({ error: 'Could not count this' }); }
});
app.get('/api/products/:id', async (req, res) => {
  const doc = await findPublicProduct(req.params.id);
  if (!doc) return res.status(404).json({ error: 'Product not found' });
  res.json(productCard(doc));
});
app.get('/products/:id', async (req, res) => {
  const doc = await findPublicProduct(req.params.id);
  res.set('Cache-Control', 'no-store');
  if (!doc) return res.status(404).type('text').send('Product not found');
  res.type('html').send(productPreview(doc));
});

app.post('/api/auth/register', authRateLimit, async (req, res) => {
  try {
    const { name, email, password, role: accountRole, phone = '', store: storeInput } = req.body;
    if (!name || !email || !password || !['buyer', 'seller'].includes(accountRole)) return res.status(400).json({ error: 'Name, email, password, and buyer/seller account type are required' });
    if (String(password).length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
    if (accountRole === 'seller' && (!storeInput?.name || !storeInput?.province)) return res.status(400).json({ error: 'Store name and province are required for seller accounts' });
    if (accountRole === 'seller' && !isPhone(phone || storeInput.phone)) return res.status(400).json({ error: 'Enter a phone number so buyers can reach your store' });
    const hash = await bcrypt.hash(password, 12);
    let user, store = null;
    if (accountRole === 'seller') {
      const base = slugify(storeInput.name) || 'store';
      let slug = base;
      for (let suffix = 1; await Store.exists({ slug }); suffix += 1) slug = `${base}-${suffix}`;
      const session = await mongoose.startSession();
      try {
        await session.withTransaction(async () => {
          [user] = await User.create([{ name, email: String(email).toLowerCase().trim(), passwordHash: hash, role: accountRole, phone }], { session });
          [store] = await Store.create([{ owner: user._id, name: storeInput.name, slug, category: storeInput.category || 'Retailer', phone: phone || storeInput.phone || '', province: storeInput.province, district: storeInput.district || '', description: storeInput.description || '' }], { session });
        });
      } finally { await session.endSession(); }
    } else user = await User.create({ name, email: String(email).toLowerCase().trim(), passwordHash: hash, role: accountRole, phone });
    setSession(res, user);
    res.status(201).json({ user: publicUser(user), store });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'That email is already registered' });
    res.status(400).json({ error: 'Could not create account' });
  }
});

app.post('/api/auth/login', authRateLimit, async (req, res) => {
  const email = String(req.body.email || '').toLowerCase().trim();
  const user = await User.findOne({ email });
  if (!user || user.isActive === false || !(await bcrypt.compare(String(req.body.password || ''), user.passwordHash))) return res.status(401).json({ error: 'Email or password is incorrect' });
  const store = user.role === 'seller' ? await Store.findOne({ owner: user._id }).lean() : null;
  setSession(res, user);
  res.json({ user: publicUser(user), store });
});
const hashResetToken = token => crypto.createHash('sha256').update(token).digest('hex');
// Administrator accounts are excluded, so one administrator can never take over another.
const resetFilter = token => typeof token === 'string' && /^[\w-]{43}$/.test(token) && { 'passwordReset.tokenHash': hashResetToken(token), 'passwordReset.expiresAt': { $gt: new Date() }, role: { $ne: 'admin' }, isActive: { $ne: false } };
app.post('/api/auth/reset-password/check', authRateLimit, async (req, res) => {
  const filter = resetFilter(req.body.token);
  const user = filter && await User.findOne(filter);
  if (!user) return res.status(400).json({ error: 'This reset link no longer works' });
  res.json({ email: user.email });
});
app.post('/api/auth/reset-password', authRateLimit, async (req, res) => {
  const { token, password } = req.body;
  if (typeof password !== 'string' || password.length < 10) return res.status(400).json({ error: 'Password must be at least 10 characters' });
  const filter = resetFilter(token);
  // Checked again in the update itself, so two people opening the same link cannot both use it.
  const user = filter && await User.exists(filter) && await User.findOneAndUpdate(filter, { $set: { passwordHash: await bcrypt.hash(password, 12) }, $unset: { passwordReset: 1 }, $inc: { sessionVersion: 1 } }, { new: true });
  if (!user) return res.status(410).json({ error: 'This reset link no longer works' });
  const store = user.role === 'seller' ? await Store.findOne({ owner: user._id }).lean() : null;
  setSession(res, user);
  res.json({ user: publicUser(user), store });
});
app.post('/api/auth/logout', (_req, res) => res.clearCookie(cookieName, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.COOKIE_SAME_SITE || 'lax', path: '/' }).json({ ok: true }));
app.get('/api/auth/me', auth, async (req, res) => {
  const store = req.user.role === 'seller' ? await Store.findOne({ owner: req.user._id }).lean() : null;
  res.json({ user: publicUser(req.user), store });
});

const safeRegex = value => new RegExp(String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
const pageParams = req => ({ page: Math.max(1, Number(req.query.page) || 1), limit: Math.max(1, Math.min(50, Number(req.query.limit) || 25)) });
async function auditedChange({ actor, action, targetType, targetId, summary, changes, mutate }) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const model = { user: User, store: Store, product: Product, order: Order, banner: Banner, popup: Popup, setting: Setting, ad: Ad }[targetType];
      const original = await model.findById(targetId).session(session).lean();
      result = await mutate(session);
      const fieldMap = Object.fromEntries(Object.keys(changes).map(key => [key, key === 'status' && targetType === 'user' ? 'isActive' : key]));
      const before = Object.fromEntries(Object.entries(fieldMap).map(([key, field]) => [key, original?.[field] ?? null]));
      await AdminAudit.create([{ actor: actor._id, action, targetType, targetId, summary, changes: { before, after: changes } }], { session });
    });
    return result;
  } finally { await session.endSession(); }
}
const adminError = (res, error, fallback) => res.status(error.status || 500).json({ error: error.message || fallback });
const notFound = (message = 'Record not found') => Object.assign(new Error(message), { status: 404 });

app.get('/api/admin/overview', ...adminOnly, async (_req, res) => {
  try {
    const [users, suspendedUsers, stores, verificationRequests, listings, hiddenListings, orders, requestedOrders] = await Promise.all([
      User.countDocuments(), User.countDocuments({ isActive: false }), Store.countDocuments(), Store.countDocuments({ 'verification.status': 'requested' }),
      Product.countDocuments(), Product.countDocuments({ isActive: false }), Order.countDocuments(), Order.countDocuments({ status: 'requested' }),
    ]);
    res.json({ users, suspendedUsers, stores, verificationRequests, listings, hiddenListings, orders, requestedOrders });
  } catch (error) { adminError(res, error, 'Could not load admin overview'); }
});
app.get('/api/admin/users', ...adminOnly, async (req, res) => {
  try {
    const { page, limit } = pageParams(req); const filter = {};
    if (req.query.status === 'active') filter.isActive = { $ne: false };
    if (req.query.status === 'suspended') filter.isActive = false;
    if (['buyer', 'seller', 'admin'].includes(req.query.role)) filter.role = req.query.role;
    if (req.query.q) { const match = safeRegex(req.query.q); filter.$or = [{ name: match }, { email: match }, { phone: match }]; }
    const [items, total] = await Promise.all([User.find(filter).select('name email role phone isActive createdAt').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(filter)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { adminError(res, error, 'Could not load users'); }
});
app.patch('/api/admin/users/:id/status', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('User not found');
    if (!['active', 'suspended'].includes(req.body.status)) return res.status(400).json({ error: 'Choose active or suspended status' });
    if (String(req.user._id) === req.params.id) return res.status(400).json({ error: 'You cannot suspend your own admin account' });
    const result = await auditedChange({ actor: req.user, action: 'user.status', targetType: 'user', targetId: req.params.id, summary: `Changed user status to ${req.body.status}`, changes: { status: req.body.status }, mutate: async session => {
      const user = await User.findById(req.params.id).session(session);
      if (!user || user.role === 'admin') throw notFound('User not found or cannot be moderated');
      user.isActive = req.body.status === 'active'; await user.save({ session });
      return { id: user._id, name: user.name, email: user.email, role: user.role, isActive: user.isActive };
    } });
    res.json({ user: result });
  } catch (error) { adminError(res, error, 'Could not update user status'); }
});
app.post('/api/admin/users/:id/reset-link', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('User not found');
    const token = crypto.randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    const user = await auditedChange({ actor: req.user, action: 'user.reset-link', targetType: 'user', targetId: req.params.id, summary: 'Created a password reset link', changes: { resetLinkExpires: expiresAt }, mutate: async session => {
      const found = await User.findOneAndUpdate({ _id: req.params.id, role: { $ne: 'admin' }, isActive: { $ne: false } }, { $set: { passwordReset: { tokenHash: hashResetToken(token), expiresAt } } }, { new: true, session });
      if (!found) throw notFound('Reset links are only for active buyer and seller accounts');
      return found;
    } });
    const store = !user.phone && user.role === 'seller' ? await Store.findOne({ owner: user._id }).lean() : null;
    res.set('Cache-Control', 'no-store').status(201).json({ token, expiresAt, phone: user.phone || store?.phone || '' });
  } catch (error) { adminError(res, error, 'Could not create the reset link'); }
});
app.get('/api/admin/stores', ...adminOnly, async (req, res) => {
  try {
    const { page, limit } = pageParams(req); const filter = {};
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'inactive') filter.isActive = false;
    if (req.query.status === 'unverified') filter.verified = false;
    const waiting = req.query.status === 'requested';
    if (waiting) filter['verification.status'] = 'requested';
    if (req.query.q) filter.$or = [{ name: safeRegex(req.query.q) }, { province: safeRegex(req.query.q) }, { district: safeRegex(req.query.q) }, { phone: safeRegex(req.query.q) }];
    const [items, total] = await Promise.all([Store.find(filter).select('+verification').populate('owner', 'name email phone isActive role').sort(waiting ? { 'verification.requestedAt': 1 } : { createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Store.countDocuments(filter)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { adminError(res, error, 'Could not load stores'); }
});
app.patch('/api/admin/stores/:id/moderation', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Store not found');
    const changes = {};
    for (const key of ['isActive', 'verified']) if (typeof req.body[key] === 'boolean') changes[key] = req.body[key];
    if (!Object.keys(changes).length) return res.status(400).json({ error: 'Provide verified and/or isActive as a boolean' });
    const summary = changes.verified === true ? 'Gave the shop the verified badge' : changes.verified === false ? 'Declined or removed the verified badge' : 'Updated store verification or availability';
    const logged = { ...changes };
    if (typeof changes.verified === 'boolean') Object.assign(changes, { 'verification.status': changes.verified ? 'approved' : 'declined', 'verification.decidedAt': new Date(), 'verification.reason': changes.verified ? '' : String(req.body.reason ?? '').trim().slice(0, 300) });
    const store = await auditedChange({ actor: req.user, action: 'store.moderation', targetType: 'store', targetId: req.params.id, summary, changes: logged, mutate: session => Store.findByIdAndUpdate(req.params.id, { $set: changes }, { new: true, runValidators: true, session }).lean().then(value => value || Promise.reject(notFound('Store not found'))) });
    res.json({ store });
  } catch (error) { adminError(res, error, 'Could not update store'); }
});
app.get('/api/admin/stores/:id', ...adminOnly, async (req, res) => {
  try {
    const store = mongoose.isValidObjectId(req.params.id) && await Store.findById(req.params.id).populate('owner', 'name email phone role').lean();
    if (!store) throw notFound('Shop not found');
    res.json({ store });
  } catch (error) { adminError(res, error, 'Could not open the shop'); }
});
// The web address of the shop stays the same when its name changes, so links people already shared keep working.
app.patch('/api/admin/stores/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    const current = mongoose.isValidObjectId(req.params.id) && await Store.findById(req.params.id).lean();
    if (!current) throw notFound('Shop not found');
    const changed = () => Object.assign(new Error('This shop was changed while you were editing. Load the latest details, then make your change again.'), { status: 409 });
    if (req.body.updatedAt !== current.updatedAt?.toISOString()) throw changed();
    const changes = Object.fromEntries(Object.entries(shopFields(req.body)).filter(([key, value]) => value !== String(current[key] ?? '')));
    if (!Object.keys(changes).length) return res.json({ store: current, changed: [] });
    const words = { name: 'name', phone: 'phone', province: 'province', district: 'district', description: 'introduction' };
    const store = await auditedChange({ actor: req.user, action: 'store.edit', targetType: 'store', targetId: req.params.id, summary: `Edited ${current.name}: ${Object.keys(changes).map(key => words[key]).join(', ')}`, changes, mutate: session => Store.findOneAndUpdate({ _id: current._id, updatedAt: current.updatedAt }, { $set: changes }, { new: true, runValidators: true, session }).lean().then(value => value || Promise.reject(changed())) });
    res.json({ store, changed: Object.keys(changes).map(key => words[key]) });
  } catch (error) { adminError(res, error, 'Could not save the shop'); }
});
app.get('/api/admin/products', ...adminOnly, async (req, res) => {
  try {
    const { page, limit } = pageParams(req); const filter = {};
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'hidden') filter.isActive = false;
    if (req.query.category && categories.includes(req.query.category)) filter.category = req.query.category;
    if (req.query.q) {
      const match = safeRegex(req.query.q); const stores = await Store.find({ name: match }).distinct('_id');
      filter.$or = [{ name: match }, { description: match }, { store: { $in: stores } }];
    }
    const [items, total] = await Promise.all([Product.find(filter).populate('store', 'name slug isActive').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Product.countDocuments(filter)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { adminError(res, error, 'Could not load listings'); }
});
app.patch('/api/admin/products/:id/moderation', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Listing not found');
    if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ error: 'Provide isActive as a boolean' });
    const product = await auditedChange({ actor: req.user, action: 'product.moderation', targetType: 'product', targetId: req.params.id, summary: req.body.isActive ? 'Restored listing' : 'Hid listing', changes: { isActive: req.body.isActive }, mutate: session => Product.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true, runValidators: true, session }).lean().then(value => value || Promise.reject(notFound('Listing not found'))) });
    res.json({ product });
  } catch (error) { adminError(res, error, 'Could not update listing'); }
});
app.get('/api/admin/orders', ...adminOnly, async (req, res) => {
  try {
    const { page, limit } = pageParams(req); const filter = {};
    if (['requested', 'accepted', 'rejected'].includes(req.query.status)) filter.status = req.query.status;
    if (req.query.q) filter.orderNumber = safeRegex(req.query.q);
    const [items, total] = await Promise.all([Order.find(filter).populate('buyer', 'name email phone').populate('store', 'name slug province district').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), Order.countDocuments(filter)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { adminError(res, error, 'Could not load orders'); }
});
app.patch('/api/admin/orders/:id/status', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Order not found');
    if (!['accepted', 'rejected'].includes(req.body.status)) return res.status(400).json({ error: 'Order status must be accepted or rejected' });
    const order = await auditedChange({ actor: req.user, action: 'order.status', targetType: 'order', targetId: req.params.id, summary: `Admin changed order status to ${req.body.status}`, changes: { status: req.body.status }, mutate: async session => {
      const current = await Order.findById(req.params.id).session(session);
      if (!current || current.status !== 'requested') throw Object.assign(new Error('Only requested orders can be updated'), { status: 409 });
      if (req.body.status === 'accepted') for (const item of current.items) {
        const update = await Product.updateOne({ _id: item.product, store: current.store, isActive: true, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } }, { session });
        if (!update.modifiedCount) throw Object.assign(new Error(`${item.name} no longer has enough stock`), { status: 409 });
      }
      current.status = req.body.status; await current.save({ session }); return current.toObject();
    } });
    res.json({ order });
  } catch (error) { adminError(res, error, 'Could not update order'); }
});
app.get('/api/admin/audit', ...adminOnly, async (req, res) => {
  try {
    const { page, limit } = pageParams(req); const filter = {};
    if (req.query.type && ['user', 'store', 'product', 'order'].includes(req.query.type)) filter.targetType = req.query.type;
    if (req.query.q) {
      const match = safeRegex(req.query.q); const actors = await User.find({ $or: [{ name: match }, { email: match }] }).distinct('_id');
      filter.$or = [{ action: match }, { summary: match }, { targetType: match }, { actor: { $in: actors } }];
    }
    const [items, total] = await Promise.all([AdminAudit.find(filter).populate('actor', 'name email').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), AdminAudit.countDocuments(filter)]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (error) { adminError(res, error, 'Could not load admin activity'); }
});

app.get('/api/products', async (req, res) => {
  try {
    const { q, category, sort = 'newest', page = '1', limit = '24', province, district, minPrice, maxPrice } = req.query;
    const normalizedQuery = typeof q === 'string' ? q.trim().replace(/\s+/g, ' ') : '';
  const filter = { isActive: true, store: { $in: await Store.find({ isActive: true }).distinct('_id') } };
    if (category && category !== 'All') filter.category = category;
    if (province || district) {
      const storeFilter = { isActive: true };
      if (province) storeFilter.province = province;
      if (district) storeFilter.district = new RegExp(`^${String(district).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
      filter.store = { $in: await Store.find(storeFilter).distinct('_id') };
    }
    if (minPrice || maxPrice) filter.price = { ...(minPrice ? { $gte: Number(minPrice) } : {}), ...(maxPrice ? { $lte: Number(maxPrice) } : {}) };
    if (normalizedQuery) {
      // Every word must appear somewhere in the listing or its shop name. Part words match, and "pipes" also finds "pipe".
      const words = normalizedQuery.split(' ').slice(0, 8).map(word => new RegExp((word.length > 3 ? word.replace(/s$/i, '') : word).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
      filter.$and = await Promise.all(words.map(async word => ({ $or: [{ name: word }, { category: word }, { description: word }, { store: { $in: await Store.find({ name: word, isActive: true }).distinct('_id') } }] })));
    }
    const safeLimit = Math.max(1, Math.min(48, Number(limit) || 24));
    const currentPage = Math.max(1, Number(page) || 1);
    let query = Product.find(filter).populate('store', 'name slug province district phone verified');
    if (sort === 'price-asc') query = query.sort({ price: 1 });
    else if (sort === 'price-desc') query = query.sort({ price: -1 });
    else if (sort === 'rating') query = query.sort({ rating: -1 });
    else query = query.sort({ createdAt: -1 });
    const [docs, total] = await Promise.all([query.skip((currentPage - 1) * safeLimit).limit(safeLimit).lean(), Product.countDocuments(filter)]);
    res.json({ items: docs.map(productCard), total, page: currentPage, pages: Math.ceil(total / safeLimit) });
  } catch { res.status(500).json({ error: 'Could not load products' }); }
});
app.get('/api/stores/:slug', async (req, res) => {
  const store = await Store.findOne({ slug: req.params.slug, isActive: true }).select('-owner').lean();
  if (!store) return res.status(404).json({ error: 'Store not found' });
  const [products, productCount] = await Promise.all([Product.find({ store: store._id, isActive: true }).sort({ createdAt: -1 }).limit(48).lean(), Product.countDocuments({ store: store._id, isActive: true })]);
  res.json({ store, products: products.map(productCard), productCount });
});

// Measurements arrive as an object, or as JSON text when photos are sent with them. Empty boxes are left out.
const sizeFrom = value => {
  let given = value;
  if (typeof value === 'string') { try { given = JSON.parse(value); } catch { given = null; } }
  const size = {};
  for (const side of ['width', 'depth', 'height']) {
    if (given?.[side] === undefined || given[side] === null || given[side] === '') continue;
    const length = Number(given[side]);
    if (!Number.isFinite(length) || length < 1 || length > 1000) throw Object.assign(new Error('Measurements must be between 1 and 1000 cm'), { status: 400 });
    size[side] = Math.round(length * 10) / 10;
  }
  return size;
};
const requireUploadConfig = (req, res, next) => isCloudinaryReady ? next() : res.status(503).json({ error: 'Product image upload is not configured on this server' });
app.post('/api/seller/products', auth, role('seller'), sellerStore, requireUploadConfig, upload.array('images', 8), async (req, res) => {
  try {
    const { name, description, category, price, unit, stock } = req.body;
    if (!name || !categories.includes(category) || !Number.isFinite(Number(price)) || Number(price) < 0) return res.status(400).json({ error: 'Name, valid category, and non-negative price are required' });
    const size = sizeFrom(req.body.size);
    const uploaded = await Promise.all((req.files || []).map(file => uploadImage(file.buffer)));
    const images = uploaded.map(file => ({ url: file.secure_url, publicId: file.public_id }));
    const product = await Product.create({ store: req.store._id, name, description, category, price: Number(price), unit: unit || 'piece', stock: Number(stock || 0), size, images });
    res.status(201).json(product);
  } catch (error) { res.status(400).json({ error: error.status === 400 ? error.message : 'Could not create product' }); }
});
app.patch('/api/seller/products/:id', auth, role('seller'), sellerStore, async (req, res) => {
  const allowed = ['name', 'description', 'category', 'price', 'unit', 'stock'];
  const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (update.category && !categories.includes(update.category)) return res.status(400).json({ error: 'Invalid product category' });
  if (req.body.size !== undefined) update.size = sizeFrom(req.body.size);
  if (update.price !== undefined) {
    update.price = Number(update.price);
    if (!(update.price >= 0)) return res.status(400).json({ error: 'Enter a price of 0 or more' });
    const current = await Product.findOne({ _id: req.params.id, store: req.store._id }).select('price wasPrice cutAt priceSince createdAt').lean();
    if (current) Object.assign(update, priceChange(current, update.price));
  }
  const product = await Product.findOneAndUpdate({ _id: req.params.id, store: req.store._id }, update, { new: true, runValidators: true });
  if (!product) return res.status(404).json({ error: 'Product not found in your store' });
  res.json(product);
});
// body.order lists the photos in display order: the publicId of each one to keep, and "new" where the next uploaded file goes.
const arrangePhotos = async (product, req) => {
  const files = req.files || [];
  let order;
  try { order = JSON.parse(req.body.order); } catch { order = null; }
  const kept = Array.isArray(order) ? order.filter(entry => entry !== 'new') : [];
  if (!Array.isArray(order) || order.length > 8 || order.length - kept.length !== files.length || new Set(kept).size !== kept.length || kept.some(id => !product.images.some(image => image.publicId === id))) throw Object.assign(new Error('The photos could not be arranged. Reload the page and try again.'), { status: 400 });
  const results = await Promise.allSettled(files.map(file => uploadImage(file.buffer)));
  const uploaded = results.filter(result => result.status === 'fulfilled').map(result => ({ url: result.value.secure_url, publicId: result.value.public_id }));
  if (uploaded.length !== results.length) {
    await discardPhotos(uploaded);
    throw Object.assign(new Error('A photo could not be uploaded. Use JPG, PNG or WebP photos.'), { status: 400 });
  }
  const queue = [...uploaded];
  const images = order.map(entry => entry === 'new' ? queue.shift() : product.images.find(image => image.publicId === entry));
  return { images, uploaded, removed: product.images.filter(image => !kept.includes(image.publicId)) };
};
const discardPhotos = images => Promise.all(images.map(image => cloudinary.uploader.destroy(image.publicId).catch(() => null)));
app.put('/api/seller/products/:id/images', auth, role('seller'), sellerStore, requireUploadConfig, upload.array('images', 8), async (req, res) => {
  const product = mongoose.isValidObjectId(req.params.id) && await Product.findOne({ _id: req.params.id, store: req.store._id }).lean();
  if (!product) return res.status(404).json({ error: 'Product not found in your store' });
  const { images, uploaded, removed } = await arrangePhotos(product, req);
  try { await Product.updateOne({ _id: product._id, store: req.store._id }, { images }, { runValidators: true }); }
  catch (error) { await discardPhotos(uploaded); throw error; }
  await discardPhotos(removed);
  res.json({ images });
});
// Which photo shows the front and where its four corners are. Sending null takes 3D away again.
const frontFrom = (value, product) => {
  if (value === null) return { $unset: { front: 1 } };
  const points = Array.isArray(value?.points) ? value.points.map(Number) : [];
  if (points.length !== 8 || points.some(point => !(point >= 0 && point <= 1)) || !product.images.some(image => image.publicId === value.photo)) throw Object.assign(new Error('The corners of the front could not be saved. Mark them again.'), { status: 400 });
  return { $set: { front: { photo: value.photo, points: points.map(point => Math.round(point * 1e4) / 1e4) } } };
};
app.put('/api/seller/products/:id/front', auth, role('seller'), sellerStore, async (req, res) => {
  const product = mongoose.isValidObjectId(req.params.id) && await Product.findOne({ _id: req.params.id, store: req.store._id }).lean();
  if (!product) return res.status(404).json({ error: 'Product not found in your store' });
  try { res.json(await Product.findByIdAndUpdate(product._id, frontFrom(req.body.front, product), { new: true, runValidators: true }).lean()); }
  catch (error) { res.status(error.status || 500).json({ error: error.status ? error.message : 'Could not save the front' }); }
});
app.get('/api/seller/verification', auth, role('seller'), sellerStore, async (req, res) => {
  const store = await Store.findById(req.store._id).select('+verification').lean();
  res.json({ verified: store.verified, request: store.verification || null });
});
app.post('/api/seller/verification', auth, role('seller'), sellerStore, upload.single('photo'), async (req, res) => {
  const text = key => String(req.body[key] ?? '').trim();
  const request = { status: 'requested', contactName: text('contactName'), contactPhone: text('contactPhone'), address: text('address'), registration: text('registration'), note: text('note'), photo: null, requestedAt: new Date() };
  if (request.contactName.length < 3) return res.status(400).json({ error: 'Enter the full name of the owner' });
  if (!isPhone(request.contactPhone)) return res.status(400).json({ error: 'Enter a phone number we can call' });
  if (request.address.length < 6) return res.status(400).json({ error: 'Tell us where the shop is: sector, street and a landmark' });
  if (request.contactName.length > 120 || request.address.length > 300 || request.registration.length > 40 || request.note.length > 500) return res.status(400).json({ error: 'One of the answers is too long' });
  if (req.store.verified) return res.status(409).json({ error: 'Your shop is already verified' });
  let photo;
  try {
    if (req.file) {
      if (!isCloudinaryReady) return res.status(503).json({ error: 'Photos cannot be uploaded now. Send your request without one.' });
      photo = await uploadImage(req.file.buffer).catch(() => { throw badRequest('The photo could not be uploaded. Use a JPG, PNG or WebP photo.'); });
      request.photo = { url: photo.secure_url, publicId: photo.public_id };
    }
    // Only one request waits at a time, even if the button is pressed twice.
    const before = await Store.findOneAndUpdate({ _id: req.store._id, verified: { $ne: true }, 'verification.status': { $ne: 'requested' } }, { $set: { verification: request } }, { runValidators: true }).select('+verification').lean();
    if (!before) { if (photo) await discardPhotos([request.photo]); return res.status(409).json({ error: 'We already have your request. We will call you.' }); }
    if (before.verification?.photo) await discardPhotos([before.verification.photo]);
    res.status(201).json({ verified: false, request });
  } catch (error) {
    if (photo) await discardPhotos([request.photo]);
    res.status(error.status || 500).json({ error: error.status ? error.message : 'Could not send your request' });
  }
});
// The same rules whether the seller or an administrator fills in the shop's details.
const shopFields = body => {
  const text = key => String(body[key] ?? '').trim();
  const fields = { name: text('name'), phone: text('phone'), province: text('province'), district: text('district'), description: text('description') };
  if (!fields.name || !fields.province || !fields.district) throw badRequest('Store name, province and district are required');
  if (!isPhone(fields.phone)) throw badRequest('Enter a phone number so buyers can reach the shop');
  if (fields.name.length > 120 || fields.description.length > 2000 || fields.province.length > 60 || fields.district.length > 60) throw badRequest('The store name or introduction is too long');
  return fields;
};
app.patch('/api/seller/store', auth, role('seller'), sellerStore, async (req, res) => {
  let fields;
  try { fields = shopFields(req.body); } catch (error) { return res.status(400).json({ error: error.message }); }
  // The badge says this name and number were checked, so changing either sends the shop back to be checked again.
  const digits = value => String(value ?? '').replace(/\D/g, '');
  if (req.store.verified && (fields.name !== req.store.name || digits(fields.phone) !== digits(req.store.phone))) Object.assign(fields, { verified: false, 'verification.status': 'requested', 'verification.requestedAt': new Date() });
  res.json({ store: await Store.findByIdAndUpdate(req.store._id, { $set: fields }, { new: true, runValidators: true }).lean() });
});
app.delete('/api/seller/products/:id', auth, role('seller'), sellerStore, async (req, res) => {
  const product = await Product.findOneAndUpdate({ _id: req.params.id, store: req.store._id }, { isActive: false }, { new: true });
  if (!product) return res.status(404).json({ error: 'Product not found in your store' });
  if (isCloudinaryReady) await Promise.all(product.images.map(image => cloudinary.uploader.destroy(image.publicId).catch(() => null)));
  res.json({ ok: true });
});
// Administrators can list on behalf of any active store and correct any listing. Every change is recorded in the activity log.
const listingFields = body => {
  const text = key => String(body[key] ?? '').trim();
  const fields = { name: text('name'), description: text('description'), category: text('category'), price: Number(text('price') || NaN), unit: text('unit') || 'piece', stock: Number(text('stock') || 0) };
  if (!fields.name || !categories.includes(fields.category) || !Number.isFinite(fields.price) || fields.price < 0) throw Object.assign(new Error('Name, valid category, and non-negative price are required'), { status: 400 });
  if (body.size !== undefined) fields.size = sizeFrom(body.size);
  if (body.picked !== undefined) fields.picked = String(body.picked) === 'true';
  if (!Number.isInteger(fields.stock) || fields.stock < 0) throw Object.assign(new Error('Stock must be a whole number of 0 or more'), { status: 400 });
  if (fields.name.length > 140 || fields.unit.length > 24 || fields.description.length > 5000) throw Object.assign(new Error('The name, unit or description is too long'), { status: 400 });
  return fields;
};
// BereProperty's own shop, shared by all administrators and opened the first time one of them lists under it.
const platformStore = async actor => {
  const find = async () => Store.findOne({ owner: { $in: await User.find({ role: 'admin' }).distinct('_id') } }).sort({ createdAt: 1 }).lean();
  let store = await find();
  if (!store) {
    let slug = 'bereproperty';
    for (let suffix = 1; await Store.exists({ slug }); suffix += 1) slug = `bereproperty-${suffix}`;
    const _id = new mongoose.Types.ObjectId();
    const fields = { name: 'BereProperty', slug, phone: '+250 780 675 812', province: 'Kigali City', description: 'Products sold directly by BereProperty.' };
    try {
      store = await auditedChange({ actor, action: 'store.create', targetType: 'store', targetId: _id, summary: 'Opened the BereProperty shop', changes: fields, mutate: async session => (await Store.create([{ _id, owner: actor._id, ...fields }], { session }))[0] });
    } catch (error) {
      // Another request opened it at the same moment.
      store = error.code === 11000 && await find();
      if (!store) throw error;
    }
  }
  if (!store.isActive) throw Object.assign(new Error('The BereProperty shop is inactive. Activate it under Stores first.'), { status: 409 });
  return store;
};
app.get('/api/admin/products/:id', ...adminOnly, async (req, res) => {
  const product = mongoose.isValidObjectId(req.params.id) && await Product.findById(req.params.id).populate('store', 'name slug isActive').lean();
  if (!product) return res.status(404).json({ error: 'Listing not found' });
  res.json({ product });
});
app.post('/api/admin/products', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.array('images', 8), async (req, res) => {
  let uploaded = [];
  try {
    const fields = listingFields(req.body);
    const store = req.body.store === 'bereproperty' ? await platformStore(req.user) : mongoose.isValidObjectId(req.body.store) && await Store.findOne({ _id: req.body.store, isActive: true }).lean();
    if (!store) return res.status(400).json({ error: 'Choose an active store for this listing' });
    const results = await Promise.allSettled((req.files || []).map(file => uploadImage(file.buffer)));
    uploaded = results.filter(result => result.status === 'fulfilled').map(result => result.value);
    if (uploaded.length !== results.length) throw Object.assign(new Error('A photo could not be uploaded. Use JPG, PNG or WebP photos.'), { status: 400 });
    const _id = new mongoose.Types.ObjectId();
    const product = await auditedChange({ actor: req.user, action: 'product.create', targetType: 'product', targetId: _id, summary: `Added ${fields.name} to ${store.name}`, changes: { ...fields, store: store._id }, mutate: async session => {
      const [created] = await Product.create([{ _id, ...fields, store: store._id, images: uploaded.map(file => ({ url: file.secure_url, publicId: file.public_id })) }], { session });
      return created;
    } });
    res.status(201).json({ product });
  } catch (error) {
    await Promise.all(uploaded.map(file => cloudinary.uploader.destroy(file.public_id).catch(() => null)));
    adminError(res, error, 'Could not create listing');
  }
});
app.patch('/api/admin/products/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Listing not found');
    const fields = listingFields(req.body);
    const product = await auditedChange({ actor: req.user, action: 'product.edit', targetType: 'product', targetId: req.params.id, summary: `Edited ${fields.name}`, changes: fields, mutate: async session => {
      const current = await Product.findById(req.params.id).session(session).lean();
      if (!current) throw notFound('Listing not found');
      return Product.findByIdAndUpdate(req.params.id, { ...fields, ...priceChange(current, fields.price) }, { new: true, runValidators: true, session }).lean();
    } });
    res.json({ product });
  } catch (error) { adminError(res, error, 'Could not update listing'); }
});
app.put('/api/admin/products/:id/images', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.array('images', 8), async (req, res) => {
  let uploaded = [];
  try {
    const product = mongoose.isValidObjectId(req.params.id) && await Product.findById(req.params.id).lean();
    if (!product) throw notFound('Listing not found');
    const photos = await arrangePhotos(product, req);
    uploaded = photos.uploaded;
    await auditedChange({ actor: req.user, action: 'product.edit', targetType: 'product', targetId: req.params.id, summary: `Changed the photos of ${product.name}`, changes: { added: photos.uploaded.length, removed: photos.removed.length }, mutate: session => Product.findByIdAndUpdate(req.params.id, { images: photos.images }, { new: true, runValidators: true, session }).lean().then(value => value || Promise.reject(notFound('Listing not found'))) });
    uploaded = [];
    await discardPhotos(photos.removed);
    res.json({ images: photos.images });
  } catch (error) {
    await discardPhotos(uploaded);
    adminError(res, error, 'Could not update the photos');
  }
});
app.put('/api/admin/products/:id/front', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    const product = mongoose.isValidObjectId(req.params.id) && await Product.findById(req.params.id).lean();
    if (!product) throw notFound('Listing not found');
    const update = frontFrom(req.body.front, product);
    const saved = await auditedChange({ actor: req.user, action: 'product.edit', targetType: 'product', targetId: req.params.id, summary: `${req.body.front ? 'Set' : 'Removed'} the 3D front of ${product.name}`, changes: { front: Boolean(req.body.front) }, mutate: session => Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true, session }).lean().then(value => value || Promise.reject(notFound('Listing not found'))) });
    res.json({ product: saved });
  } catch (error) { adminError(res, error, 'Could not save the front'); }
});
app.get('/api/seller/products', auth, role('seller'), sellerStore, async (req, res) => res.json({ items: await Product.find({ store: req.store._id }).sort({ createdAt: -1 }).lean() }));

const populatedCart = async userId => {
  const cart = await Cart.findOne({ user: userId }).populate({ path: 'items.product', populate: { path: 'store', select: 'name slug province district phone verified' } }).lean();
  return { items: (cart?.items || []).filter(item => item.product?.isActive).map(item => ({ product: productCard(item.product), quantity: item.quantity })) };
};
app.get('/api/cart', auth, role('buyer'), async (req, res) => res.json(await populatedCart(req.user._id)));
app.put('/api/cart', auth, role('buyer'), async (req, res) => {
  const input = Array.isArray(req.body.items) ? req.body.items : [];
  const quantities = new Map();
  for (const item of input) {
    if (!mongoose.isValidObjectId(item.productId) || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 999) return res.status(400).json({ error: 'Cart items are invalid' });
    quantities.set(String(item.productId), (quantities.get(String(item.productId)) || 0) + Number(item.quantity));
  }
  const activeIds = await Product.find({ _id: { $in: [...quantities.keys()] }, isActive: true }).distinct('_id');
  const items = activeIds.map(product => ({ product, quantity: Math.min(999, quantities.get(String(product))) }));
  await Cart.findOneAndUpdate({ user: req.user._id }, { user: req.user._id, items }, { upsert: true, new: true, runValidators: true });
  res.json(await populatedCart(req.user._id));
});
app.post('/api/cart/merge', auth, role('buyer'), async (req, res) => {
  const existing = await Cart.findOne({ user: req.user._id }).lean();
  const merged = new Map((existing?.items || []).map(item => [String(item.product), item.quantity]));
  for (const item of Array.isArray(req.body.items) ? req.body.items : []) {
    if (mongoose.isValidObjectId(item.productId) && Number.isInteger(Number(item.quantity)) && Number(item.quantity) > 0) merged.set(String(item.productId), Math.min(999, (merged.get(String(item.productId)) || 0) + Number(item.quantity)));
  }
  const products = await Product.find({ _id: { $in: [...merged.keys()] }, isActive: true }).select('_id stock').lean();
  const items = products.filter(product => product.stock > 0).map(product => ({ product: product._id, quantity: Math.min(product.stock, merged.get(String(product._id))) }));
  await Cart.findOneAndUpdate({ user: req.user._id }, { user: req.user._id, items }, { upsert: true, new: true, runValidators: true });
  res.json(await populatedCart(req.user._id));
});

app.post('/api/orders', auth, role('buyer'), async (req, res) => {
  const { items, delivery } = req.body;
  if (!Array.isArray(items) || !items.length || !delivery?.province || !delivery?.district) return res.status(400).json({ error: 'Add items and delivery province/district to place an order request' });
  const phone = String(delivery.phone || req.user.phone || '').trim();
  if (!isPhone(phone)) return res.status(400).json({ error: 'Enter a phone number so the supplier can reach you' });
  const quantities = new Map();
  for (const item of items) {
    if (!mongoose.isValidObjectId(item.productId) || !Number.isInteger(Number(item.quantity)) || Number(item.quantity) < 1 || Number(item.quantity) > 999) return res.status(400).json({ error: 'One or more basket items are invalid' });
    quantities.set(String(item.productId), (quantities.get(String(item.productId)) || 0) + Number(item.quantity));
  }
  const products = await Product.find({ _id: { $in: [...quantities.keys()] }, isActive: true }).populate('store', 'name slug');
  if (products.length !== quantities.size) return res.status(409).json({ error: 'A basket product is no longer available' });
  const grouped = new Map();
  for (const p of products) {
    const quantity = quantities.get(String(p._id));
    if (!p.store || p.stock < quantity) return res.status(409).json({ error: `${p.name} does not have enough stock` });
    const key = String(p.store._id);
    if (!grouped.has(key)) grouped.set(key, { store: p.store._id, items: [], subtotal: 0 });
    const group = grouped.get(key);
    group.items.push({ product: p._id, name: p.name, image: p.images[0]?.url || '', unit: p.unit, unitPrice: p.price, quantity });
    group.subtotal += p.price * quantity;
  }
  const session = await mongoose.startSession();
  let savedOrders = [];
  try {
    await session.withTransaction(async () => {
      const orders = [];
      for (const group of grouped.values()) {
        const [order] = await Order.create([{
          orderNumber: `TB-${Date.now()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
          buyer: req.user._id, store: group.store, items: group.items,
          delivery: { province: delivery.province, district: delivery.district, address: delivery.address || '', notes: delivery.notes || '', phone },
          subtotal: group.subtotal, paymentStatus: 'pending_manual', status: 'requested',
        }], { session });
        orders.push(order);
      }
      savedOrders = orders;
    });
    res.status(201).json({ orders: savedOrders });
  } catch { res.status(500).json({ error: 'Could not save all seller order requests' }); }
  finally { await session.endSession(); }
});
app.get('/api/account/orders', auth, role('buyer'), async (req, res) => {
  const orders = await Order.find({ buyer: req.user._id }).populate('store', 'name slug phone').sort({ createdAt: -1 }).lean();
  res.json({ items: orders });
});
app.get('/api/seller/orders', auth, role('seller'), sellerStore, async (req, res) => {
  const orders = await Order.find({ store: req.store._id }).populate('buyer', 'name email phone').sort({ createdAt: -1 }).lean();
  res.json({ items: orders });
});
app.patch('/api/seller/orders/:id', auth, role('seller'), sellerStore, async (req, res) => {
  if (!['accepted', 'rejected'].includes(req.body.status)) return res.status(400).json({ error: 'Order status must be accepted or rejected' });
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: req.params.id, store: req.store._id, status: 'requested' }).session(session);
      if (!order) throw Object.assign(new Error('Order not found or already handled'), { status: 404 });
      if (req.body.status === 'accepted') {
        for (const item of order.items) {
          const update = await Product.updateOne({ _id: item.product, store: req.store._id, isActive: true, stock: { $gte: item.quantity } }, { $inc: { stock: -item.quantity } }, { session });
          if (!update.modifiedCount) throw Object.assign(new Error(`${item.name} no longer has enough stock`), { status: 409 });
        }
      }
      order.status = req.body.status;
      await order.save({ session });
      result = order;
    });
    res.json({ order: result });
  } catch (error) { res.status(error.status || 500).json({ error: error.message || 'Could not update order' }); }
  finally { await session.endSession(); }
});

app.get('/api/banners', async (_req, res) => {
  const now = new Date();
  const items = await Banner.find({ isActive: true, $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] }] }).sort({ createdAt: -1 }).limit(5).select('title accent text buttonLabel link colour image').lean();
  res.json({ items });
});
const badRequest = message => Object.assign(new Error(message), { status: 400 });
const siteHosts = req => [req.get('host'), ...allowedOrigins.map(origin => new URL(origin).host), 'bereproperty.rw', 'www.bereproperty.rw'];
// Links to this website are kept as a path, so they open without leaving the app. Anything else must be a secure web address.
const bannerLink = (value, req) => {
  const link = String(value || '').trim();
  if (!link || /^\/(?![\\/])/.test(link)) return link;
  let url;
  try { url = new URL(/^[a-z][a-z\d+.-]*:/i.test(link) ? link : `https://${link}`); } catch { throw badRequest('The button link is not a web address'); }
  if (url.protocol !== 'https:') throw badRequest('The button link must start with https://');
  return siteHosts(req).includes(url.host) ? url.pathname + url.search + url.hash : url.href;
};
// A day starts and ends on Rwanda time, two hours ahead of UTC all year.
const bannerDay = (value, time) => {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T${time}+02:00`) : new Date(NaN);
  if (Number.isNaN(date.getTime())) throw badRequest('Choose a valid date');
  return date;
};
const bannerFields = req => {
  const text = key => String(req.body[key] || '').trim();
  const fields = { title: text('title'), accent: text('accent'), text: text('text'), buttonLabel: text('buttonLabel'), link: bannerLink(req.body.link, req), colour: text('colour') || 'forest', startsAt: bannerDay(req.body.startsOn, '00:00:00'), endsAt: bannerDay(req.body.endsOn, '23:59:59') };
  if (!fields.title) throw badRequest('Write a headline for the banner');
  for (const [key, limit] of Object.entries({ title: 50, accent: 40, text: 180, buttonLabel: 28, link: 500 })) if (fields[key].length > limit) throw badRequest(`Use at most ${limit} characters in each banner field`);
  if (!bannerColours.includes(fields.colour)) throw badRequest('Choose one of the banner colours');
  if (Boolean(fields.buttonLabel) !== Boolean(fields.link)) throw badRequest('A button needs both words and a link');
  if (fields.startsAt && fields.endsAt && fields.endsAt < fields.startsAt) throw badRequest('The last day must be after the first day');
  return fields;
};
const uploadBannerPhoto = async req => {
  if (!req.file) throw badRequest('Choose a photo for the banner');
  const file = await uploadImage(req.file.buffer).catch(() => { throw badRequest('The photo could not be uploaded. Use a JPG, PNG or WebP photo.'); });
  return { url: file.secure_url, publicId: file.public_id };
};
app.get('/api/admin/banners', ...adminOnly, async (_req, res) => res.json({ items: await Banner.find().sort({ createdAt: -1 }).limit(100).lean() }));
app.post('/api/admin/banners', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let image = null;
  try {
    const fields = bannerFields(req);
    if (req.body.photo === 'new') image = await uploadBannerPhoto(req);
    const _id = new mongoose.Types.ObjectId();
    const banner = await auditedChange({ actor: req.user, action: 'banner.create', targetType: 'banner', targetId: _id, summary: `Added the banner ${fields.title}`, changes: fields, mutate: async session => (await Banner.create([{ _id, ...fields, image }], { session }))[0] });
    res.status(201).json({ banner });
  } catch (error) {
    if (image) await discardPhotos([image]);
    adminError(res, error, 'Could not add the banner');
  }
});
app.put('/api/admin/banners/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let uploaded = null;
  try {
    const current = mongoose.isValidObjectId(req.params.id) && await Banner.findById(req.params.id).lean();
    if (!current) throw notFound('Banner not found');
    const fields = bannerFields(req);
    if (req.body.photo === 'new') uploaded = await uploadBannerPhoto(req);
    const image = uploaded || (req.body.photo === 'none' ? null : current.image);
    const banner = await auditedChange({ actor: req.user, action: 'banner.edit', targetType: 'banner', targetId: current._id, summary: `Edited the banner ${fields.title}`, changes: { ...fields, image }, mutate: async session => await Banner.findByIdAndUpdate(current._id, { ...fields, image }, { new: true, runValidators: true, session }).lean() || Promise.reject(notFound('Banner not found')) });
    uploaded = null;
    if (current.image && current.image.publicId !== image?.publicId) await discardPhotos([current.image]);
    res.json({ banner });
  } catch (error) {
    if (uploaded) await discardPhotos([uploaded]);
    adminError(res, error, 'Could not save the banner');
  }
});
app.patch('/api/admin/banners/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Banner not found');
    if (typeof req.body.isActive !== 'boolean') throw badRequest('Choose to show or hide the banner');
    const { isActive } = req.body;
    const banner = await auditedChange({ actor: req.user, action: 'banner.visibility', targetType: 'banner', targetId: req.params.id, summary: isActive ? 'Turned a banner on' : 'Hid a banner', changes: { isActive }, mutate: async session => await Banner.findByIdAndUpdate(req.params.id, { isActive }, { new: true, session }).lean() || Promise.reject(notFound('Banner not found')) });
    res.json({ banner });
  } catch (error) { adminError(res, error, 'Could not update the banner'); }
});
app.delete('/api/admin/banners/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Banner not found');
    const banner = await auditedChange({ actor: req.user, action: 'banner.delete', targetType: 'banner', targetId: req.params.id, summary: 'Deleted a banner', changes: { title: null }, mutate: async session => await Banner.findByIdAndDelete(req.params.id, { session }).lean() || Promise.reject(notFound('Banner not found')) });
    if (banner.image) await discardPhotos([banner.image]);
    res.json({ ok: true });
  } catch (error) { adminError(res, error, 'Could not delete the banner'); }
});

// Pop-ups written by administrators, and the switches for the ready-made ones.
const popupGroups = ['greeting', 'saved', 'basket', 'fresh', 'install', 'verify'];
const popupStatRateLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 60, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please try again later.' } });
app.get('/api/popups', async (_req, res) => {
  const now = new Date();
  const [items, setting, logos] = await Promise.all([
    Popup.find({ isActive: true, $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] }] }).sort({ createdAt: -1 }).limit(10).select('-shown -used -closed -isActive -createdAt -updatedAt -startsAt -endsAt -__v').lean(),
    Setting.findOne({ key: 'popups' }).lean(),
    Setting.findOne({ key: 'logos' }).lean(),
  ]);
  res.json({ items, off: setting?.off || [], logosOff: logos?.off || [] });
});
app.post('/api/popups/:id/:what', popupStatRateLimit, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id) || !['shown', 'used', 'closed'].includes(req.params.what)) return res.status(404).json({ error: 'Pop-up not found' });
  await Popup.updateOne({ _id: req.params.id, isActive: true }, { $inc: { [req.params.what]: 1 } }, { timestamps: false });
  res.status(204).end();
});
const popupFields = req => {
  const text = key => String(req.body[key] || '').trim();
  const fields = { title: text('title'), accent: text('accent'), text: text('text'), buttonLabel: text('buttonLabel'), link: bannerLink(req.body.link, req), countdownLabel: text('countdownLabel'), countdownTo: bannerDay(req.body.countdownOn, '00:00:00'), startsAt: bannerDay(req.body.startsOn, '00:00:00'), endsAt: bannerDay(req.body.endsOn, '23:59:59') };
  for (const [key, list] of Object.entries(popupChoices)) {
    fields[key] = text(key) || list[0];
    if (!list.includes(fields[key])) throw badRequest('Choose one of the options in each list');
  }
  if (!fields.title) throw badRequest('Write a headline for the pop-up');
  for (const [key, limit] of Object.entries({ title: 60, accent: 40, text: 240, buttonLabel: 28, link: 500, countdownLabel: 40 })) if (fields[key].length > limit) throw badRequest(`Use at most ${limit} characters there`);
  if (Boolean(fields.buttonLabel) !== Boolean(fields.link)) throw badRequest('A button needs both words and a link');
  if (fields.startsAt && fields.endsAt && fields.endsAt < fields.startsAt) throw badRequest('The last day must be after the first day');
  return fields;
};
app.get('/api/admin/popups', ...adminOnly, async (_req, res) => {
  const [items, setting] = await Promise.all([Popup.find().sort({ createdAt: -1 }).limit(100).lean(), Setting.findOne({ key: 'popups' }).lean()]);
  res.json({ items, off: setting?.off || [] });
});
app.put('/api/admin/popups/ready-made', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!Array.isArray(req.body.off) || req.body.off.some(group => !popupGroups.includes(group))) throw badRequest('Choose from the list');
    const off = [...new Set(req.body.off)];
    const setting = await Setting.findOneAndUpdate({ key: 'popups' }, { $setOnInsert: { off: [] } }, { upsert: true, new: true }).lean();
    await auditedChange({ actor: req.user, action: 'setting.popups', targetType: 'setting', targetId: setting._id, summary: off.length ? `Switched off ready-made pop-ups: ${off.join(', ')}` : 'Switched on all ready-made pop-ups', changes: { off }, mutate: session => Setting.findByIdAndUpdate(setting._id, { off }, { new: true, session }).lean() });
    res.json({ off });
  } catch (error) { adminError(res, error, 'Could not save this'); }
});
// The logos for special days are drawn in the website. Administrators only choose which days it dresses up.
app.get('/api/admin/logos', ...adminOnly, async (_req, res) => {
  const setting = await Setting.findOne({ key: 'logos' }).lean();
  res.json({ off: setting?.off || [] });
});
app.put('/api/admin/logos', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!Array.isArray(req.body.off) || req.body.off.length > 60 || !req.body.off.every(day => typeof day === 'string' && /^[a-z-]{3,30}$/.test(day))) throw badRequest('Choose from the list');
    const off = [...new Set(req.body.off)];
    const setting = await Setting.findOneAndUpdate({ key: 'logos' }, { $setOnInsert: { off: [] } }, { upsert: true, new: true }).lean();
    await auditedChange({ actor: req.user, action: 'setting.logos', targetType: 'setting', targetId: setting._id, summary: off.length ? `Switched off the logos for: ${off.join(', ')}` : 'Switched on all special logos', changes: { off }, mutate: session => Setting.findByIdAndUpdate(setting._id, { off }, { new: true, session }).lean() });
    res.json({ off });
  } catch (error) { adminError(res, error, 'Could not save this'); }
});
app.post('/api/admin/popups', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let image = null;
  try {
    const fields = popupFields(req);
    if (req.body.photo === 'new') image = await uploadBannerPhoto(req);
    const _id = new mongoose.Types.ObjectId();
    const popup = await auditedChange({ actor: req.user, action: 'popup.create', targetType: 'popup', targetId: _id, summary: `Added the pop-up ${fields.title}`, changes: fields, mutate: async session => (await Popup.create([{ _id, ...fields, image }], { session }))[0] });
    res.status(201).json({ popup });
  } catch (error) {
    if (image) await discardPhotos([image]);
    adminError(res, error, 'Could not add the pop-up');
  }
});
app.put('/api/admin/popups/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let uploaded = null;
  try {
    const current = mongoose.isValidObjectId(req.params.id) && await Popup.findById(req.params.id).lean();
    if (!current) throw notFound('Pop-up not found');
    const fields = popupFields(req);
    if (req.body.photo === 'new') uploaded = await uploadBannerPhoto(req);
    const image = uploaded || (req.body.photo === 'none' ? null : current.image);
    const popup = await auditedChange({ actor: req.user, action: 'popup.edit', targetType: 'popup', targetId: current._id, summary: `Edited the pop-up ${fields.title}`, changes: { ...fields, image }, mutate: async session => await Popup.findByIdAndUpdate(current._id, { ...fields, image }, { new: true, runValidators: true, session }).lean() || Promise.reject(notFound('Pop-up not found')) });
    uploaded = null;
    if (current.image && current.image.publicId !== image?.publicId) await discardPhotos([current.image]);
    res.json({ popup });
  } catch (error) {
    if (uploaded) await discardPhotos([uploaded]);
    adminError(res, error, 'Could not save the pop-up');
  }
});
app.patch('/api/admin/popups/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Pop-up not found');
    if (typeof req.body.isActive !== 'boolean') throw badRequest('Choose to show or hide the pop-up');
    const { isActive } = req.body;
    const popup = await auditedChange({ actor: req.user, action: 'popup.visibility', targetType: 'popup', targetId: req.params.id, summary: isActive ? 'Turned a pop-up on' : 'Hid a pop-up', changes: { isActive }, mutate: async session => await Popup.findByIdAndUpdate(req.params.id, { isActive }, { new: true, session }).lean() || Promise.reject(notFound('Pop-up not found')) });
    res.json({ popup });
  } catch (error) { adminError(res, error, 'Could not update the pop-up'); }
});
app.delete('/api/admin/popups/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Pop-up not found');
    const popup = await auditedChange({ actor: req.user, action: 'popup.delete', targetType: 'popup', targetId: req.params.id, summary: 'Deleted a pop-up', changes: { title: null }, mutate: async session => await Popup.findByIdAndDelete(req.params.id, { session }).lean() || Promise.reject(notFound('Pop-up not found')) });
    if (popup.image) await discardPhotos([popup.image]);
    res.json({ ok: true });
  } catch (error) { adminError(res, error, 'Could not delete the pop-up'); }
});

// Moving ads. The website writes most of them itself from the products in stock; administrators add their own, and choose where and how fast all of them run.
const adDefaults = { on: true, seconds: 9, off: [], places: {}, chosen: {} };
const adName = name => typeof name === 'string' && (adKinds.includes(name) || /^p-[a-z0-9-]{1,90}$/.test(name) || name === 'wall-ask');
const adStatRateLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 120, standardHeaders: 'draft-8', legacyHeaders: false, message: { error: 'Too many requests. Please try again later.' } });
app.get('/api/ads', async (_req, res) => {
  const now = new Date();
  const [items, setting] = await Promise.all([
    Ad.find({ isActive: true, $and: [{ $or: [{ startsAt: null }, { startsAt: { $lte: now } }] }, { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] }] }).sort({ createdAt: -1 }).limit(12).select('title accent text buttonLabel link paint image places').lean(),
    Setting.findOne({ key: 'ads' }).lean(),
  ]);
  res.json({ items, settings: { ...adDefaults, ...setting?.data } });
});
app.post('/api/ads/:id/:what', adStatRateLimit, async (req, res) => {
  const { id, what } = req.params;
  if (!['shown', 'used'].includes(what)) return res.status(404).json({ error: 'Ad not found' });
  if (adKinds.includes(id)) await Setting.updateOne({ key: 'ads' }, { $inc: { [`counts.${id}.${what}`]: 1 } }, { upsert: true, timestamps: false });
  else if (mongoose.isValidObjectId(id)) await Ad.updateOne({ _id: id, isActive: true }, { $inc: { [what]: 1 } }, { timestamps: false });
  else return res.status(404).json({ error: 'Ad not found' });
  res.status(204).end();
});
const adFields = req => {
  const text = key => String(req.body[key] || '').trim();
  const places = [...new Set(text('places').split(',').filter(Boolean))];
  const fields = { title: text('title'), accent: text('accent'), text: text('text'), buttonLabel: text('buttonLabel'), link: bannerLink(req.body.link, req), paint: text('paint') || 'forest', places, startsAt: bannerDay(req.body.startsOn, '00:00:00'), endsAt: bannerDay(req.body.endsOn, '23:59:59') };
  if (!fields.title) throw badRequest('Write a headline for the ad');
  for (const [key, limit] of Object.entries({ title: 50, accent: 40, text: 120, buttonLabel: 24, link: 500 })) if (fields[key].length > limit) throw badRequest(`Use at most ${limit} characters there`);
  if (!adPaints.includes(fields.paint)) throw badRequest('Choose one of the colours');
  if (!places.length || places.some(place => !adPlaces.includes(place))) throw badRequest('Choose at least one place for the ad');
  if (Boolean(fields.buttonLabel) !== Boolean(fields.link)) throw badRequest('A button needs both words and a link');
  if (fields.startsAt && fields.endsAt && fields.endsAt < fields.startsAt) throw badRequest('The last day must be after the first day');
  return fields;
};
// A GIF is kept as it is, so that it still moves. Photos are made smaller like everywhere else.
const uploadMoving = buffer => new Promise((resolve, reject) => { cloudinary.uploader.upload_stream({ folder: 'bereproperty/ads', allowed_formats: ['gif'] }, (error, result) => error ? reject(error) : resolve(result)).end(buffer); });
const uploadAdPicture = async req => {
  if (!req.file) throw badRequest('Choose a photo or a GIF for the ad');
  if (req.file.buffer.subarray(0, 4).toString('latin1') !== 'GIF8') return { ...await uploadBannerPhoto(req), moving: false };
  const file = await uploadMoving(req.file.buffer).catch(() => { throw badRequest('The GIF could not be uploaded. Try a smaller one.'); });
  return { url: file.secure_url, publicId: file.public_id, moving: true };
};
app.get('/api/admin/ads', ...adminOnly, async (_req, res) => {
  const [items, setting] = await Promise.all([Ad.find().sort({ createdAt: -1 }).limit(100).lean(), Setting.findOne({ key: 'ads' }).lean()]);
  res.json({ items, settings: { ...adDefaults, ...setting?.data }, counts: setting?.counts || {} });
});
app.put('/api/admin/ads/settings', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    const { on, seconds, off, places, chosen } = req.body, plain = value => value && typeof value === 'object' && !Array.isArray(value);
    if (typeof on !== 'boolean' || !adSpeeds.includes(seconds)) throw badRequest('Choose from the list');
    if (!Array.isArray(off) || off.length > 200 || !off.every(adName)) throw badRequest('Choose from the list');
    if (!plain(places) || !Object.entries(places).every(([place, value]) => adPlaces.includes(place) && typeof value === 'boolean')) throw badRequest('Choose from the list of places');
    if (!plain(chosen) || Object.keys(chosen).length > 200 || !Object.entries(chosen).every(([name, list]) => adName(name) && Array.isArray(list) && list.every(place => adPlaces.includes(place)))) throw badRequest('Choose from the list of places');
    const data = { on, seconds, off: [...new Set(off)], places, chosen: Object.fromEntries(Object.entries(chosen).map(([name, list]) => [name, [...new Set(list)]])) };
    const setting = await Setting.findOneAndUpdate({ key: 'ads' }, { $setOnInsert: { off: [] } }, { upsert: true, new: true }).lean();
    await auditedChange({ actor: req.user, action: 'setting.ads', targetType: 'setting', targetId: setting._id, summary: on ? 'Changed where and how the moving ads run' : 'Switched off all moving ads', changes: { data }, mutate: session => Setting.findByIdAndUpdate(setting._id, { data }, { new: true, session }).lean() });
    res.json({ settings: data });
  } catch (error) { adminError(res, error, 'Could not save this'); }
});
app.post('/api/admin/ads', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let image = null;
  try {
    const fields = adFields(req);
    image = await uploadAdPicture(req);
    const _id = new mongoose.Types.ObjectId();
    const ad = await auditedChange({ actor: req.user, action: 'ad.create', targetType: 'ad', targetId: _id, summary: `Added the ad ${fields.title}`, changes: fields, mutate: async session => (await Ad.create([{ _id, ...fields, image }], { session }))[0] });
    res.status(201).json({ ad });
  } catch (error) {
    if (image) await discardPhotos([image]);
    adminError(res, error, 'Could not add the ad');
  }
});
app.put('/api/admin/ads/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, requireUploadConfig, upload.single('image'), async (req, res) => {
  let uploaded = null;
  try {
    const current = mongoose.isValidObjectId(req.params.id) && await Ad.findById(req.params.id).lean();
    if (!current) throw notFound('Ad not found');
    const fields = adFields(req);
    if (req.body.photo === 'new') uploaded = await uploadAdPicture(req);
    const image = uploaded || current.image;
    const ad = await auditedChange({ actor: req.user, action: 'ad.edit', targetType: 'ad', targetId: current._id, summary: `Edited the ad ${fields.title}`, changes: { ...fields, image }, mutate: async session => await Ad.findByIdAndUpdate(current._id, { ...fields, image }, { new: true, runValidators: true, session }).lean() || Promise.reject(notFound('Ad not found')) });
    uploaded = null;
    if (current.image && current.image.publicId !== image.publicId) await discardPhotos([current.image]);
    res.json({ ad });
  } catch (error) {
    if (uploaded) await discardPhotos([uploaded]);
    adminError(res, error, 'Could not save the ad');
  }
});
app.patch('/api/admin/ads/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Ad not found');
    if (typeof req.body.isActive !== 'boolean') throw badRequest('Choose to show or hide the ad');
    const { isActive } = req.body;
    const ad = await auditedChange({ actor: req.user, action: 'ad.visibility', targetType: 'ad', targetId: req.params.id, summary: isActive ? 'Turned an ad on' : 'Hid an ad', changes: { isActive }, mutate: async session => await Ad.findByIdAndUpdate(req.params.id, { isActive }, { new: true, session }).lean() || Promise.reject(notFound('Ad not found')) });
    res.json({ ad });
  } catch (error) { adminError(res, error, 'Could not update the ad'); }
});
app.delete('/api/admin/ads/:id', adminOriginCheck, ...adminOnly, adminMutationRateLimit, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound('Ad not found');
    const ad = await auditedChange({ actor: req.user, action: 'ad.delete', targetType: 'ad', targetId: req.params.id, summary: 'Deleted an ad', changes: { title: null }, mutate: async session => await Ad.findByIdAndDelete(req.params.id, { session }).lean() || Promise.reject(notFound('Ad not found')) });
    if (ad.image) await discardPhotos([ad.image]);
    res.json({ ok: true });
  } catch (error) { adminError(res, error, 'Could not delete the ad'); }
});

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) return res.status(400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 8 MB or smaller' : error.message });
  const status = Number(error.status || error.statusCode) || 500;
  if (status >= 500) console.error('API request failed:', error.message);
  res.status(status >= 400 && status < 600 ? status : 500).json({ error: status < 500 ? error.message : 'Unexpected server error' });
});

if (!isVercel) {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) {
    console.error('Set MONGODB_URI and JWT_SECRET in the server .env before starting the API.');
    process.exit(1);
  }
  connectDatabase().then(() => {
    console.log('MongoDB connected');
    app.listen(port, () => console.log(`BereProperty API listening on ${port}`));
  }).catch(error => {
    console.error('MongoDB connection failed:', error.message);
    process.exit(1);
  });
}

export default app;
