import mongoose from 'mongoose';

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 418 },
});

const Counter = mongoose.model('Counter', counterSchema);

export async function getNextReferenceId() {
  const year = new Date().getFullYear();
  const doc = await Counter.findByIdAndUpdate(
    'complaint_ref',
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return `AMT-${year}-${String(doc.seq).padStart(4, '0')}`;
}

const complaintSchema = new mongoose.Schema(
  {
    referenceId: { type: String, required: true, unique: true, index: true },
    citizenId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, minlength: 5 },
    description: { type: String, required: true, trim: true, minlength: 10 },
    category: {
      type: String,
      required: true,
      enum: [
        'Potholes',
        'Garbage overflow',
        'Broken streetlights',
        'Water leakage',
        'Drainage problems',
        'Other issues',
      ],
      index: true,
    },
    ward: { type: String, required: true, default: 'Ward 01 (Rajapeth)' },
    address: { type: String, required: true, trim: true },
    latitude: { type: Number, required: true, min: -90, max: 90 },
    longitude: { type: Number, required: true, min: -180, max: 180 },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [longitude, latitude]
    },
    photoUrl: { type: String, default: null },
    voiceNoteUrl: { type: String, default: null },
    voiceLanguage: { type: String, default: null },
    resolutionPhotoUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ['Pending', 'Verified', 'In Progress', 'Resolved', 'Rejected'],
      default: 'Pending',
      index: true,
    },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
    reportedSeverity: { type: Number, default: 20, min: 0, max: 40 },
    verifiedSeverity: { type: Number, default: 20, min: 0, max: 40 },
    verifiedSafetyRisk: { type: Number, default: 15, min: 0, max: 30 },
    upvoteCount: { type: Number, default: 0, min: 0 },
    upvotePoints: { type: Number, default: 0, min: 0, max: 20 },
    durationPoints: { type: Number, default: 0, min: 0, max: 10 },
    priorityScore: { type: Number, default: 35, min: 0, max: 100, index: true },
    priorityTier: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low'],
      default: 'Low',
    },
    isSeverityVerified: { type: Boolean, default: false },
    officialRemarks: { type: String, default: null },
    resolvedAt: { type: Date, default: null },
    citizenVerificationStatus: {
      type: String,
      enum: ['unverified', 'confirmed_fixed', 'reopened'],
      default: 'unverified',
    },
    citizenVerifiedAt: { type: Date, default: null },
    reopenReason: { type: String, default: null },
    reopenCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

complaintSchema.index({ location: '2dsphere' });
complaintSchema.index({ priorityScore: -1, createdAt: -1 });

export default mongoose.model('Complaint', complaintSchema);
