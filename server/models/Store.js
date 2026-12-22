import mongoose from 'mongoose';

// What a seller sends to be verified. Kept out of every query unless it is asked for by name, because buyers must never see it.
const verificationSchema = new mongoose.Schema({
  status: { type: String, enum: ['requested', 'approved', 'declined'], required: true },
  contactName: { type: String, default: '', trim: true, maxlength: 120 },
  contactPhone: { type: String, default: '', trim: true, maxlength: 30 },
  address: { type: String, default: '', trim: true, maxlength: 300 },
  registration: { type: String, default: '', trim: true, maxlength: 40 },
  note: { type: String, default: '', trim: true, maxlength: 500 },
  photo: { type: new mongoose.Schema({ url: String, publicId: String }, { _id: false }), default: null },
  reason: { type: String, default: '', trim: true, maxlength: 300 },
  requestedAt: Date,
  decidedAt: Date,
}, { _id: false });

const storeSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  name: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, index: true },
  description: { type: String, default: '', maxlength: 2000 },
  category: { type: String, default: 'Retailer' },
  phone: { type: String, default: '', trim: true },
  country: { type: String, default: 'Rwanda' },
  province: { type: String, required: true },
  district: { type: String, default: '' },
  verified: { type: Boolean, default: false },
  verification: { type: verificationSchema, select: false },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Store', storeSchema);
