import mongoose from 'mongoose';

// Choices for the whole website, one document for each subject. "popups" keeps the groups of ready-made pop-ups that are switched off.
// "logos" keeps the special days on which the logo stays as it is.
// "ads" keeps in "data" where and how fast the moving ads run, and in "counts" how often each kind was seen and pressed.
const settingSchema = new mongoose.Schema({
  key: { type: String, required: true, unique: true },
  off: { type: [String], default: [] },
  data: { type: mongoose.Schema.Types.Mixed, default: undefined },
  counts: { type: mongoose.Schema.Types.Mixed, default: undefined },
}, { timestamps: true });

export default mongoose.model('Setting', settingSchema);
