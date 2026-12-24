import mongoose from 'mongoose';

// The same choices as in src/popups/looks.js.
export const popupChoices = {
  picture: ['gift', 'shop', 'truck', 'parcel', 'tag', 'basket', 'heart', 'phone', 'home', 'search', 'hat', 'sign', 'noel', 'year'],
  tone: ['forest', 'amber', 'night', 'clay', 'cream'],
  effect: ['none', 'stars', 'lights', 'fireworks'],
  form: ['card', 'window'],
  page: ['all', 'home', 'products', 'basket'],
  audience: ['all', 'guests', 'buyers', 'sellers'],
  moment: ['soon', 'later', 'half', 'leaving'],
  often: ['once', 'day', 'visit'],
};
const choice = key => ({ type: String, enum: popupChoices[key], default: popupChoices[key][0] });

const popupSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 60 },
  accent: { type: String, default: '', trim: true, maxlength: 40 },
  text: { type: String, default: '', trim: true, maxlength: 240 },
  buttonLabel: { type: String, default: '', trim: true, maxlength: 28 },
  link: { type: String, default: '', trim: true, maxlength: 500 },
  image: { type: new mongoose.Schema({ url: String, publicId: String }, { _id: false }), default: null },
  ...Object.fromEntries(Object.keys(popupChoices).map(key => [key, choice(key)])),
  countdownTo: { type: Date, default: null },
  countdownLabel: { type: String, default: '', trim: true, maxlength: 40 },
  startsAt: { type: Date, default: null },
  endsAt: { type: Date, default: null },
  isActive: { type: Boolean, default: true },
  // How often it was shown, its button pressed, and closed.
  shown: { type: Number, default: 0 },
  used: { type: Number, default: 0 },
  closed: { type: Number, default: 0 },
}, { timestamps: true });

export default mongoose.model('Popup', popupSchema);
