import mongoose from 'mongoose';

const complaintUpdateSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    previousStatus: { type: String, default: null },
    newStatus: { type: String, required: true },
    remarks: { type: String, default: null },
    photoUrl: { type: String, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('ComplaintUpdate', complaintUpdateSchema);
