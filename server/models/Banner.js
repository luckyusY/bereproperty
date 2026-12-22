import mongoose from 'mongoose';

export const bannerColours = ['forest', 'amber', 'blue', 'clay'];

const bannerSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 50 },
  accent: { type: String, default: '', trim: true, maxlength: 40 },
  text: { type: String, default: '', trim: true, maxlength: 180 },
  buttonLabel: { type: String, default: '', trim: true, maxlength: 28 },
  link: { type: String, default: '', trim: true, maxlength: 500 },
  colour: { type: String, enum: bannerColours, default: 'forest' },
  image: { type: new mongoose.Schema({ url: String, publicId: String }, { _id: false }), default: null },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.model('Banner', bannerSchema);
