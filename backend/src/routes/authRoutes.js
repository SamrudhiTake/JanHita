import express from 'express';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', async (req, res) => {
  try {
    const { fullName, email, password, ward, phone } = req.body;
    if (!fullName || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    if (!password || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    // Role is always forced to 'citizen' on self-registration
    const user = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      ward: ward?.trim() || 'Ward 14 (Sitabuldi)',
      phone: phone?.trim() || null,
      role: 'citizen',
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Registration failed.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.trim().toLowerCase() }).populate('departmentId');
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const token = signToken(user);
    const safeUser = user.toSafeJSON();
    if (user.departmentId && typeof user.departmentId === 'object') {
      safeUser.departments = {
        id: user.departmentId._id.toString(),
        name: user.departmentId.name,
        code: user.departmentId.code,
      };
    }
    return res.json({ token, user: safeUser });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Login failed.' });
  }
});

router.get('/me', protect, async (req, res) => {
  const safeUser = req.user.toSafeJSON();
  if (req.user.departmentId && typeof req.user.departmentId === 'object') {
    safeUser.departments = {
      id: req.user.departmentId._id.toString(),
      name: req.user.departmentId.name,
      code: req.user.departmentId.code,
    };
  }
  return res.json({ user: safeUser });
});

router.put('/profile', protect, async (req, res) => {
  try {
    const { fullName, ward, phone } = req.body;
    if (fullName && fullName.trim().length >= 2) {
      req.user.fullName = fullName.trim();
    }
    if (ward) {
      req.user.ward = ward.trim();
    }
    if (phone !== undefined) {
      req.user.phone = phone ? phone.trim() : null;
    }
    await req.user.save();
    return res.json({ user: req.user.toSafeJSON() });
  } catch (err) {
    return res.status(500).json({ error: err.message || 'Failed to update profile.' });
  }
});

export default router;
