import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

dotenv.config();

const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD = '' } = process.env;
if (!MONGODB_URI || !ADMIN_EMAIL?.trim() || ADMIN_PASSWORD.length < 16 || Buffer.byteLength(ADMIN_PASSWORD, 'utf8') > 72) {
  console.error('Set MONGODB_URI, ADMIN_EMAIL, and an ADMIN_PASSWORD of 16 to 72 characters. Wrap the password in double quotes.');
  process.exit(1);
}

try {
  await mongoose.connect(MONGODB_URI);
  if (mongoose.connection.name !== 'bereproperty') throw new Error(`MONGODB_URI must select the bereproperty database (received ${mongoose.connection.name}).`);
  const admin = await User.findOne({ email: ADMIN_EMAIL.trim().toLowerCase(), role: 'admin' });
  if (!admin) throw new Error('No admin account has that email. No changes were made.');
  admin.passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
  admin.sessionVersion = (admin.sessionVersion || 0) + 1;
  await admin.save();
  console.log(`Password updated for ${admin.email} (${ADMIN_PASSWORD.length} characters). Remove ADMIN_EMAIL and ADMIN_PASSWORD from .env now.`);
} catch (error) {
  console.error(error.message || 'Password reset failed.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
