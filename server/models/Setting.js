import mongoose from 'mongoose';

// Choices for the whole website, one document for each subject. "popups" keeps the groups of ready-made pop-ups that are switched off.
const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  off: { type: [String], default: [] },
}, { timestamps: true });

export default mongoose.model('Setting', settingSchema);
