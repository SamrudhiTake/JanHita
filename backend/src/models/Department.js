import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, unique: true, trim: true },
    categoryMapping: { type: String, required: true, trim: true },
    headName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, trim: true },
    slaHours: { type: Number, required: true, default: 48, min: 1 },
    description: { type: String, default: null },
  },
  { timestamps: true }
);

export function serializeDepartment(d) {
  if (!d) return null;
  return {
    id: d._id.toString(),
    code: d.code,
    name: d.name,
    category_mapping: d.categoryMapping,
    head_name: d.headName,
    contact_email: d.contactEmail,
    sla_hours: d.slaHours,
    description: d.description,
    created_at: d.createdAt,
  };
}

export default mongoose.model('Department', departmentSchema);
