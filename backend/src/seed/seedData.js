import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { connectDB } from '../config/db.js';
import Department from '../models/Department.js';
import User from '../models/User.js';
import Complaint from '../models/Complaint.js';
import ComplaintUpdate from '../models/ComplaintUpdate.js';
import { computePriorityFields } from '../utils/priority.js';

const DEPARTMENTS = [
  {
    code: 'AMC-ROAD',
    name: 'Road Maintenance',
    categoryMapping: 'Potholes',
    headName: 'Er. Rajesh Deshpande',
    contactEmail: 'roads@amravaticivic.gov.in',
    slaHours: 36,
    description: 'Asphalt resurfacing, pothole patching, footpath repair, and road safety signage.',
  },
  {
    code: 'AMC-SAN',
    name: 'Sanitation Dept',
    categoryMapping: 'Garbage overflow',
    headName: 'Dr. Sunita Borkar',
    contactEmail: 'sanitation@amravaticivic.gov.in',
    slaHours: 24,
    description: 'Solid waste collection, dhalao clearance, and street sweeping operations.',
  },
  {
    code: 'AMC-ELEC',
    name: 'Electricity Dept',
    categoryMapping: 'Broken streetlights',
    headName: 'Er. Vivek Joshi',
    contactEmail: 'lighting@amravaticivic.gov.in',
    slaHours: 48,
    description: 'LED streetlamp maintenance, feeder pillar repair, and dark-zone illumination.',
  },
  {
    code: 'AMC-WATER',
    name: 'Water Supply Dept',
    categoryMapping: 'Water leakage',
    headName: 'Er. Anjali Patwardhan',
    contactEmail: 'water@amravaticivic.gov.in',
    slaHours: 18,
    description: 'Potable pipeline leak repair, valve replacement, and pressure management.',
  },
  {
    code: 'AMC-DRAIN',
    name: 'Drainage Dept',
    categoryMapping: 'Drainage problems',
    headName: 'Er. Manoj Thakre',
    contactEmail: 'drainage@amravaticivic.gov.in',
    slaHours: 36,
    description: 'Stormwater drain desilting, manhole cover replacement, and monsoon flood control.',
  },
  {
    code: 'AMC-CIVIC',
    name: 'Civic Hazards Unit',
    categoryMapping: 'Other issues',
    headName: 'Prashant Wagh',
    contactEmail: 'hazards@amravaticivic.gov.in',
    slaHours: 24,
    description: 'Fallen trees, unsafe structures, open manholes, and emergency civic hazards.',
  },
];

export async function ensureSeedData() {
  // 1. Seed Departments (or migrate old NMC codes if present)
  const legacyDeptCheck = await Department.countDocuments({ code: { $regex: '^NMC-' } });
  if (legacyDeptCheck > 0) {
    for (const d of DEPARTMENTS) {
      const legacyCode = d.code.replace('AMC-', 'NMC-');
      await Department.updateOne(
        { code: legacyCode },
        { $set: { code: d.code, contactEmail: d.contactEmail } }
      );
    }
  }
  for (const d of DEPARTMENTS) {
    await Department.updateOne({ code: d.code }, { $setOnInsert: d }, { upsert: true });
  }
  const allDepts = await Department.find();
  const deptByCode = Object.fromEntries(allDepts.map((d) => [d.code, d]));

  // 2. Seed default Admin & Demo Citizen if not present
  const adminEmail = 'admin@nagpurcivic.gov.in';
  let admin = await User.findOne({ email: adminEmail });
  if (!admin) {
    const hash = await bcrypt.hash('Admin@1234', 10);
    admin = await User.create({
      fullName: 'Priya Kulkarni (AMC Commissioner)',
      email: adminEmail,
      passwordHash: hash,
      ward: 'Ward 04 (Camp Area)',
      role: 'admin',
      departmentId: deptByCode['AMC-ROAD']?._id || null,
    });
  }

  const citizenEmail = 'citizen@nagpur.in';
  let citizen = await User.findOne({ email: citizenEmail });
  if (!citizen) {
    const hash = await bcrypt.hash('Citizen@1234', 10);
    citizen = await User.create({
      fullName: 'Aarav Deshmukh',
      email: citizenEmail,
      passwordHash: hash,
      ward: 'Ward 01 (Rajapeth)',
      phone: '+91 9823011223',
      role: 'citizen',
    });
  }

  // Migrate legacy Nagpur sample complaints to Amravati coordinates if only seeded samples exist
  const legacyRefs = [
    'NGP-2026-0418',
    'NGP-2026-0409',
    'NGP-2026-0415',
    'NGP-2026-0411',
    'NGP-2026-0398',
    'NGP-2026-0416',
  ];
  const hasLegacySamples = await Complaint.countDocuments({ referenceId: { $in: legacyRefs } });
  if (hasLegacySamples > 0) {
    await Complaint.deleteMany({ referenceId: { $in: legacyRefs } });
  }

  // 3. Seed sample Amravati complaints when empty
  const existingCount = await Complaint.countDocuments();
  if (existingCount === 0) {
    const now = Date.now();
    const samples = [
      {
        referenceId: 'AMT-2026-0418',
        citizenId: citizen._id,
        title: 'Deep pothole near Rajapeth Square Flyover',
        description:
          'Large cratered pothole on the main carriageway causing traffic bottleneck and two-wheeler skids near Rajapeth Square.',
        category: 'Potholes',
        ward: 'Ward 01 (Rajapeth)',
        address: 'Rajapeth Main Rd, Near Flyover Approach, Amravati',
        latitude: 20.9259,
        longitude: 77.7556,
        status: 'In Progress',
        departmentId: deptByCode['AMC-ROAD']?._id,
        reportedSeverity: 36,
        verifiedSeverity: 36,
        verifiedSafetyRisk: 28,
        upvoteCount: 20,
        isSeverityVerified: true,
        officialRemarks: 'Road Maintenance crew dispatched for hot-mix asphalt patching tonight at 11:00 PM.',
        createdAt: new Date(now - 5 * 86400000),
      },
      {
        referenceId: 'AMT-2026-0409',
        citizenId: citizen._id,
        title: 'Main water pipeline burst near Sai Nagar Chowk',
        description:
          'Pressurized potable water main leaking continuously onto the intersection, wasting water and flooding the road surface.',
        category: 'Water leakage',
        ward: 'Ward 16 (Sai Nagar)',
        address: 'Sai Nagar Main Rd, Near Water Tank, Amravati',
        latitude: 20.9032,
        longitude: 77.7468,
        status: 'Pending',
        departmentId: deptByCode['AMC-WATER']?._id,
        reportedSeverity: 34,
        verifiedSeverity: 34,
        verifiedSafetyRisk: 26,
        upvoteCount: 18,
        isSeverityVerified: true,
        officialRemarks: 'Queued for emergency valve shutoff and collar clamping.',
        createdAt: new Date(now - 4 * 86400000),
      },
      {
        referenceId: 'AMT-2026-0415',
        citizenId: citizen._id,
        title: 'Overflowing garbage bin near Irwin Hospital Gate',
        description:
          'Uncollected municipal waste overflowing onto the pedestrian walkway outside Irwin Chowk.',
        category: 'Garbage overflow',
        ward: 'Ward 08 (Irwin Chowk)',
        address: 'Irwin Chowk, Hospital Rd, Amravati',
        latitude: 20.9333,
        longitude: 77.7519,
        status: 'Verified',
        departmentId: deptByCode['AMC-SAN']?._id,
        reportedSeverity: 28,
        verifiedSeverity: 28,
        verifiedSafetyRisk: 22,
        upvoteCount: 18,
        isSeverityVerified: true,
        officialRemarks: 'Sanitation tipper van scheduled for morning clearance and bin sanitization.',
        createdAt: new Date(now - 4 * 86400000),
      },
      {
        referenceId: 'AMT-2026-0411',
        citizenId: citizen._id,
        title: '4 streetlights out on Gadge Nagar Main Rd',
        description:
          'Four consecutive LED streetlamps have failed near the university junction, creating a dark zone for evening commuters.',
        category: 'Broken streetlights',
        ward: 'Ward 29 (Gadge Nagar)',
        address: 'Gadge Nagar Main Rd, Amravati',
        latitude: 20.9504,
        longitude: 77.7551,
        status: 'In Progress',
        departmentId: deptByCode['AMC-ELEC']?._id,
        reportedSeverity: 20,
        verifiedSeverity: 20,
        verifiedSafetyRisk: 18,
        upvoteCount: 10,
        isSeverityVerified: true,
        officialRemarks: 'Electrical feeder fault identified; hydraulic ladder team assigned.',
        createdAt: new Date(now - 3 * 86400000),
      },
      {
        referenceId: 'AMT-2026-0398',
        citizenId: citizen._id,
        title: 'Storm drain desilting on Badnera Station Rd',
        description:
          'Clogged stormwater drain causing waterlogging near the bus stop during evening showers.',
        category: 'Drainage problems',
        ward: 'Ward 25 (Badnera)',
        address: 'Badnera Railway Station Rd, Amravati',
        latitude: 20.8676,
        longitude: 77.7347,
        status: 'Resolved',
        departmentId: deptByCode['AMC-DRAIN']?._id,
        reportedSeverity: 22,
        verifiedSeverity: 14,
        verifiedSafetyRisk: 10,
        upvoteCount: 4,
        isSeverityVerified: true,
        officialRemarks: 'Cleared by AMC Drainage squad and silt removed within 36 hours of report.',
        createdAt: new Date(now - 8 * 86400000),
        resolvedAt: new Date(now - 6 * 86400000),
      },
      {
        referenceId: 'AMT-2026-0416',
        citizenId: citizen._id,
        title: 'Damaged manhole cover near Camp Area Road',
        description:
          'Cracked cast-iron manhole slab posing hazard to cyclists and pedestrians near Camp Area garden.',
        category: 'Other issues',
        ward: 'Ward 04 (Camp Area)',
        address: 'Camp Area Main Rd, Amravati',
        latitude: 20.9378,
        longitude: 77.7689,
        status: 'Verified',
        departmentId: deptByCode['AMC-CIVIC']?._id,
        reportedSeverity: 30,
        verifiedSeverity: 30,
        verifiedSafetyRisk: 24,
        upvoteCount: 11,
        isSeverityVerified: true,
        officialRemarks: 'Barricaded by ward inspector; precast RCC slab replacement in progress.',
        createdAt: new Date(now - 2 * 86400000),
      },
    ];

    for (const s of samples) {
      const priority = computePriorityFields(s);
      const created = await Complaint.create({
        ...s,
        ...priority,
        location: { type: 'Point', coordinates: [s.longitude, s.latitude] },
      });
      await ComplaintUpdate.create({
        complaintId: created._id,
        actorId: admin._id,
        previousStatus: 'Pending',
        newStatus: created.status,
        remarks: created.officialRemarks || 'Complaint logged in CivicPulse.',
      });
    }
    console.log('Seeded 6 Amravati departments, demo accounts, and 6 Amravati sample complaints.');
  }
}

if (process.argv[1]?.endsWith('seedData.js')) {
  connectDB()
    .then(ensureSeedData)
    .then(() => {
      console.log('Seed complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}
