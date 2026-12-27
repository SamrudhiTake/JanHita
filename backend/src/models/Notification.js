import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    complaintId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Complaint',
      default: null,
    },
    title: { type: String, required: true },
    message: { type: String, required: true },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export function serializeNotification(n) {
  return {
    id: n._id.toString(),
    user_id: n.userId.toString(),
    complaint_id: n.complaintId ? n.complaintId.toString() : null,
    title: n.title,
    message: n.message,
    is_read: n.isRead,
    created_at: n.createdAt,
  };
}

export default mongoose.model('Notification', notificationSchema);
