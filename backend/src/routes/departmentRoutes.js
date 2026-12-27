import express from 'express';
import Department, { serializeDepartment } from '../models/Department.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  try {
    const depts = await Department.find().sort({ name: 1 });
    return res.json({ departments: depts.map(serializeDepartment) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

router.post('/', protect, requireAdmin, async (req, res) => {
  try {
    const { code, name, categoryMapping, headName, contactEmail, slaHours, description } = req.body;
    if (!code || !name || !categoryMapping || !headName || !contactEmail) {
      return res.status(400).json({ error: 'All required department fields must be provided.' });
    }
    const created = await Department.create({
      code: code.trim().toUpperCase(),
      name: name.trim(),
      categoryMapping: categoryMapping.trim(),
      headName: headName.trim(),
      contactEmail: contactEmail.trim(),
      slaHours: Number(slaHours || 48),
      description: description?.trim() || null,
    });
    return res.status(201).json({ department: serializeDepartment(created) });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
