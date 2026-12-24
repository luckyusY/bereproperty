import mongoose from 'mongoose';

// The same choices as in src/ads/places.js.
export const adPlaces = ['home1', 'home2', 'home3', 'list', 'listend', 'product', 'basket', 'saved', 'store', 'account', 'pages'];
export const adKinds = ['products', 'order', 'wall', 'sell', 'heart', 'badge', 'app', 'holiday'];
export const adPaints = ['forest', 'ink', 'clay', 'blue', 'teal', 'amber', 'sand'];
export const adSpeeds = [6, 9, 15, 30];

// An ad made by an administrator, with a photo or a GIF.
const adSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 50 },
  accent: { type: String, default: '', trim: true, maxlength: 40 },
  text: { type: String, default: '', trim: true, maxlength: 120 },
  buttonLabel: { type: String, default: '', trim: true, maxlength: 24 },
  link: { type: String, default: '', trim: true, maxlength: 500 },
  paint: { type: String, enum: adPaints, default: 'forest' },
  image: { type: new mongoose.Schema({ url: String, publicId: String, moving: Boolean }, { _id: false }), required: true },
  places: { type: [{ type: String, enum: adPlaces }], default: adPlaces },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  shown: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Ad', adSchema);
