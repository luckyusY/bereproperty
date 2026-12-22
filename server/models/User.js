import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['buyer', 'seller', 'admin'], required: true },
  isActive: { type: Boolean, default: true, index: true },
  phone: { type: String, default: '', trim: true },
  // Raised when the password is reset, which signs out every session made before it.
  sessionVersion: { type: Number, default: 0 },
  // Only a hash of the reset code is kept, so reading the database does not reveal a working link.
  passwordReset: { type: new mongoose.Schema({ tokenHash: String, expiresAt: Date }, { _id: false }), select: false },
}, { timestamps: true });

userSchema.index({ 'passwordReset.tokenHash': 1 }, { sparse: true });

export default mongoose.model('User', userSchema);
