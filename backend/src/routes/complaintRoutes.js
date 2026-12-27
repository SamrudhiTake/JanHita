import express from 'express';
import Complaint, { getNextReferenceId } from '../models/Complaint.js';
import ComplaintVote from '../models/ComplaintVote.js';
import ComplaintUpdate from '../models/ComplaintUpdate.js';
import Department from '../models/Department.js';
import Notification, { serializeNotification } from '../models/Notification.js';
import User from '../models/User.js';
import { protect, optionalAuth, requireAdmin } from '../middleware/auth.js';
import {
  computePriorityFields,
  defaultSafetyRiskByCategory,
  haversineMeters,
  serializeComplaint,
} from '../utils/priority.js';

const router = express.Router();

function emitRealtime(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

// List complaints + optional user voted IDs
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { mine, orderBy } = req.query;
    const filter = {};
    if (mine === 'true') {
      if (!req.user) return res.json({ complaints: [], votedIds: [] });
      filter.citizenId = req.user._id;
    }

    const sortSpec =
      orderBy === 'recent'
        ? { createdAt: -1 }
        : { priorityScore: -1, createdAt: -1 };

    const docs = await Complaint.find(filter)
      .populate('departmentId')
      .populate('citizenId', 'fullName email phone ward')
      .sort(sortSpec);

    let votedIds = [];
    if (req.user) {
      const votes = await ComplaintVote.find({ userId: req.user._id }).select('complaintId');
      votedIds = votes.map((v) => v.complaintId.toString());
    }

    return res.json({
      complaints: docs.map(serializeComplaint),
      votedIds,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Lookup by human reference ID (NGP-2026-0418)
router.get('/lookup/:referenceId', async (req, res) => {
  try {
    const ref = req.params.referenceId.trim();
    const doc = await Complaint.findOne({
      referenceId: { $regex: `^${ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    }).populate('departmentId');
    if (!doc) {
      return res.status(404).json({ error: `No complaint found for "${ref.toUpperCase()}".` });
    }
    return res.json({ complaint: serializeComplaint(doc) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Find nearby unresolved duplicates (~100m default)
router.get('/duplicates', async (req, res) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const category = req.query.category;
    const radius = Number(req.query.radius || 100);

    if (Number.isNaN(lat) || Number.isNaN(lng) || !category) {
      return res.json({ duplicates: [] });
    }

    const candidates = await Complaint.find({
      category,
      status: { $nin: ['Resolved', 'Rejected'] },
    }).limit(200);

    const nearby = candidates
      .map((c) => {
        const dist = haversineMeters(lat, lng, c.latitude, c.longitude);
        return { doc: c, distance_meters: dist };
      })
      .filter((item) => item.distance_meters <= radius)
      .sort((a, b) => a.distance_meters - b.distance_meters)
      .slice(0, 5)
      .map((item) => ({
        ...serializeComplaint(item.doc),
        distance_meters: item.distance_meters,
      }));

    return res.json({ duplicates: nearby });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Recalculate time-based duration points on all active complaints (Admin only)
router.post('/recalculate', protect, requireAdmin, async (req, res) => {
  try {
    const active = await Complaint.find({ status: { $nin: ['Resolved', 'Rejected'] } });
    for (const c of active) {
      const priority = computePriorityFields({
        verifiedSeverity: c.verifiedSeverity,
        verifiedSafetyRisk: c.verifiedSafetyRisk,
        upvoteCount: c.upvoteCount,
        createdAt: c.createdAt,
        resolvedAt: c.resolvedAt,
      });
      Object.assign(c, priority);
      await c.save();
    }
    emitRealtime(req, 'complaints:changed', { action: 'recalculated' });
    return res.json({ updated: active.length });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Get single complaint + timeline + hasVoted
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const doc = await Complaint.findById(req.params.id)
      .populate('departmentId')
      .populate('citizenId', 'fullName email phone ward');
    if (!doc) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const updates = await ComplaintUpdate.find({ complaintId: doc._id })
      .populate('actorId', 'fullName role')
      .sort({ createdAt: -1 });

    let hasVoted = false;
    if (req.user) {
      const vote = await ComplaintVote.findOne({ complaintId: doc._id, userId: req.user._id });
      hasVoted = Boolean(vote);
    }

    return res.json({
      complaint: serializeComplaint(doc),
      updates: updates.map((u) => ({
        id: u._id.toString(),
        complaint_id: u.complaintId.toString(),
        previous_status: u.previousStatus,
        new_status: u.newStatus,
        remarks: u.remarks,
        photo_url: u.photoUrl,
        created_at: u.createdAt,
        profiles: u.actorId
          ? { full_name: u.actorId.fullName, role: u.actorId.role }
          : null,
      })),
      hasVoted,
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Submit a new complaint
router.post('/', protect, async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      ward,
      address,
      latitude,
      longitude,
      photoUrl,
      voiceNoteUrl,
      voiceLanguage,
      reportedSeverity,
    } = req.body;

    let finalTitle = (title || '').trim();
    let finalDescription = (description || '').trim();
    if (voiceNoteUrl) {
      if (finalTitle.length < 5) {
        finalTitle = `Voice Complaint: ${category || 'Civic Issue'}`;
      }
      if (finalDescription.length < 10) {
        finalDescription = `Submitted via voice recording (${voiceLanguage || 'en-IN'}). Listen to attached audio note.`;
      }
    }

    if (finalTitle.length < 5) {
      return res.status(400).json({ error: 'Title must be at least 5 characters (or record a voice note).' });
    }
    if (finalDescription.length < 10) {
      return res.status(400).json({ error: 'Description must be at least 10 characters (or record a voice note).' });
    }
    if (!address || address.trim().length < 4) {
      return res.status(400).json({ error: 'Address / landmark is required.' });
    }
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isNaN(lat) || Number.isNaN(lng)) {
      return res.status(400).json({ error: 'Valid GPS coordinates are required.' });
    }

    const referenceId = await getNextReferenceId();
    const dept = await Department.findOne({ categoryMapping: category });
    const repSev = Math.min(40, Math.max(0, Number(reportedSeverity ?? 20)));
    const initialSafety = defaultSafetyRiskByCategory(category);
    const now = new Date();

    const priority = computePriorityFields({
      verifiedSeverity: repSev,
      verifiedSafetyRisk: initialSafety,
      upvoteCount: 0,
      createdAt: now,
      resolvedAt: null,
    });

    const created = await Complaint.create({
      referenceId,
      citizenId: req.user._id,
      title: finalTitle,
      description: finalDescription,
      category,
      ward: ward || req.user.ward || 'Ward 01 (Rajapeth)',
      address: address.trim(),
      latitude: lat,
      longitude: lng,
      location: { type: 'Point', coordinates: [lng, lat] },
      photoUrl: photoUrl || null,
      voiceNoteUrl: voiceNoteUrl || null,
      voiceLanguage: voiceLanguage || null,
      status: 'Pending',
      departmentId: dept ? dept._id : null,
      reportedSeverity: repSev,
      upvoteCount: 0,
      isSeverityVerified: false,
      ...priority,
    });

    await ComplaintUpdate.create({
      complaintId: created._id,
      actorId: req.user._id,
      previousStatus: null,
      newStatus: 'Pending',
      remarks: 'Complaint registered via CivicPulse portal.',
      photoUrl: created.photoUrl,
    });

    const notif = await Notification.create({
      userId: req.user._id,
      complaintId: created._id,
      title: `${created.referenceId} Submitted`,
      message: `Your complaint "${created.title}" has been registered with priority score ${created.priorityScore}/100.`,
    });

    const populated = await Complaint.findById(created._id)
      .populate('departmentId')
      .populate('citizenId', 'fullName email phone ward');

    emitRealtime(req, 'complaints:changed', { id: created._id.toString() });
    emitRealtime(req, 'notification:new', {
      userId: req.user._id.toString(),
      notification: serializeNotification(notif),
    });

    return res.status(201).json({ complaint: serializeComplaint(populated) });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to create complaint.' });
  }
});

// Toggle 1 upvote per user
router.post('/:id/vote', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const existing = await ComplaintVote.findOne({
      complaintId: complaint._id,
      userId: req.user._id,
    });

    let voted = false;
    if (existing) {
      await existing.deleteOne();
      voted = false;
    } else {
      await ComplaintVote.create({ complaintId: complaint._id, userId: req.user._id });
      voted = true;
    }

    const count = await ComplaintVote.countDocuments({ complaintId: complaint._id });
    complaint.upvoteCount = count;
    const priority = computePriorityFields({
      verifiedSeverity: complaint.verifiedSeverity,
      verifiedSafetyRisk: complaint.verifiedSafetyRisk,
      upvoteCount: count,
      createdAt: complaint.createdAt,
      resolvedAt: complaint.resolvedAt,
    });
    Object.assign(complaint, priority);
    await complaint.save();

    emitRealtime(req, 'complaints:changed', { id: complaint._id.toString() });
    return res.json({ voted, upvote_count: count, priority_score: complaint.priorityScore });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Admin Update / Verify / Assign / Resolve Complaint
router.patch('/:id', protect, requireAdmin, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const prevStatus = complaint.status;
    const {
      status,
      departmentId,
      verifiedSeverity,
      verifiedSafetyRisk,
      officialRemarks,
      resolutionPhotoUrl,
      isSeverityVerified,
    } = req.body;

    if (status !== undefined) complaint.status = status;
    if (departmentId !== undefined) complaint.departmentId = departmentId || null;
    if (verifiedSeverity !== undefined) complaint.verifiedSeverity = Number(verifiedSeverity);
    if (verifiedSafetyRisk !== undefined) complaint.verifiedSafetyRisk = Number(verifiedSafetyRisk);
    if (officialRemarks !== undefined) complaint.officialRemarks = officialRemarks || null;
    if (resolutionPhotoUrl !== undefined) complaint.resolutionPhotoUrl = resolutionPhotoUrl || null;
    if (isSeverityVerified !== undefined) complaint.isSeverityVerified = Boolean(isSeverityVerified);

    if (complaint.status === 'Resolved' && !complaint.resolvedAt) {
      complaint.resolvedAt = new Date();
      complaint.citizenVerificationStatus = 'unverified';
      complaint.citizenVerifiedAt = null;
    } else if (complaint.status !== 'Resolved') {
      complaint.resolvedAt = null;
    }

    const priority = computePriorityFields({
      verifiedSeverity: complaint.verifiedSeverity,
      verifiedSafetyRisk: complaint.verifiedSafetyRisk,
      upvoteCount: complaint.upvoteCount,
      createdAt: complaint.createdAt,
      resolvedAt: complaint.resolvedAt,
    });
    Object.assign(complaint, priority);
    await complaint.save();

    await ComplaintUpdate.create({
      complaintId: complaint._id,
      actorId: req.user._id,
      previousStatus: prevStatus,
      newStatus: complaint.status,
      remarks: complaint.officialRemarks || `Status updated to ${complaint.status}`,
      photoUrl: complaint.resolutionPhotoUrl,
    });

    const notif = await Notification.create({
      userId: complaint.citizenId,
      complaintId: complaint._id,
      title: `${complaint.referenceId} moved to ${complaint.status}`,
      message:
        complaint.officialRemarks ||
        `Your complaint status was updated to ${complaint.status}.`,
    });

    const populated = await Complaint.findById(complaint._id)
      .populate('departmentId')
      .populate('citizenId', 'fullName email phone ward');

    emitRealtime(req, 'complaints:changed', { id: complaint._id.toString() });
    emitRealtime(req, 'notification:new', {
      userId: complaint.citizenId.toString(),
      notification: serializeNotification(notif),
    });

    return res.json({ complaint: serializeComplaint(populated) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// Citizen "Confirm Fixed / Reopen" Verification Loop
router.post('/:id/verify', protect, async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    if (complaint.status !== 'Resolved') {
      return res.status(400).json({ error: 'Only resolved complaints can be verified or reopened.' });
    }

    const { action, reason } = req.body;
    if (action !== 'confirm' && action !== 'reopen') {
      return res.status(400).json({ error: 'Invalid verification action. Use "confirm" or "reopen".' });
    }

    if (action === 'confirm') {
      complaint.citizenVerificationStatus = 'confirmed_fixed';
      complaint.citizenVerifiedAt = new Date();
      await complaint.save();

      await ComplaintUpdate.create({
        complaintId: complaint._id,
        actorId: req.user._id,
        previousStatus: 'Resolved',
        newStatus: 'Resolved',
        remarks: `Confirmed fixed by ${req.user.fullName}.`,
      });
    } else {
      const reopenNote = (reason || '').trim() || 'Citizen reported the issue is still unresolved.';
      complaint.status = 'Pending';
      complaint.resolvedAt = null;
      complaint.citizenVerificationStatus = 'reopened';
      complaint.citizenVerifiedAt = new Date();
      complaint.reopenCount = (complaint.reopenCount || 0) + 1;
      complaint.reopenReason = reopenNote;

      // Boost verified safety risk slightly on reopen so it surfaces quickly
      const bumpedSafety = Math.min(30, (complaint.verifiedSafetyRisk || 15) + 5);
      const priority = computePriorityFields({
        verifiedSeverity: complaint.verifiedSeverity,
        verifiedSafetyRisk: bumpedSafety,
        upvoteCount: complaint.upvoteCount,
        createdAt: complaint.createdAt,
        resolvedAt: null,
      });
      Object.assign(complaint, priority);
      await complaint.save();

      await ComplaintUpdate.create({
        complaintId: complaint._id,
        actorId: req.user._id,
        previousStatus: 'Resolved',
        newStatus: 'Pending',
        remarks: `Reopened by ${req.user.fullName}: ${reopenNote}`,
      });

      // Notify complaint owner (if reopened by another citizen) and admins
      const admins = await User.find({ role: 'admin' }).select('_id');
      const notifyIds = new Set(admins.map((a) => a._id.toString()));
      if (complaint.citizenId.toString() !== req.user._id.toString()) {
        notifyIds.add(complaint.citizenId.toString());
      }
      for (const uid of notifyIds) {
        const notif = await Notification.create({
          userId: uid,
          complaintId: complaint._id,
          title: `${complaint.referenceId} Reopened by Citizen`,
          message: reopenNote,
        });
        emitRealtime(req, 'notification:new', {
          userId: uid,
          notification: serializeNotification(notif),
        });
      }
    }

    const populated = await Complaint.findById(complaint._id)
      .populate('departmentId')
      .populate('citizenId', 'fullName email phone ward');

    emitRealtime(req, 'complaints:changed', { id: complaint._id.toString() });
    return res.json({ complaint: serializeComplaint(populated) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
