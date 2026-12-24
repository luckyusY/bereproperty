import mongoose from 'mongoose';

// One visitor asking a shop about one product. The id is a code made from both, so it does not say who asked.
const askSchema = new mongoose.Schema({
  _id: String,
  product: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  at: { type: Date, default: Date.now, expires: 14 * 24 * 60 * 60 },
}, { versionKey: false });

export default mongoose.model('Ask', askSchema);
