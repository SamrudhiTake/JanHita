import mongoose from 'mongoose';

const complaintVoteSchema = new mongoose.Schema(
  {
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      required: true,
      index: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

complaintVoteSchema.index({ complaintId: 1, userId: 1 }, { unique: true });

export default mongoose.model('ComplaintVote', complaintVoteSchema);
