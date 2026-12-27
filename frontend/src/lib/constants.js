export const AMRAVATI_CENTER = [20.932, 77.7523];
export const NAGPUR_CENTER = AMRAVATI_CENTER;

export const AMRAVATI_WARDS = [
  'Ward 01 (Rajapeth)',
  'Ward 04 (Camp Area)',
  'Ward 08 (Irwin Chowk)',
  'Ward 12 (Rukhmini Nagar)',
  'Ward 16 (Sai Nagar)',
  'Ward 21 (Dastur Nagar)',
  'Ward 25 (Badnera)',
  'Ward 29 (Gadge Nagar)',
  'Ward 34 (Panchavati)',
  'Ward 38 (Kathora Naka)',
];
export const NAGPUR_WARDS = AMRAVATI_WARDS;

export const AMRAVATI_LOCATIONS = [
  { name: 'Rajapeth Square', ward: 'Ward 01 (Rajapeth)', lat: 20.9259, lng: 77.7556 },
  { name: 'Irwin Chowk', ward: 'Ward 08 (Irwin Chowk)', lat: 20.9333, lng: 77.7519 },
  { name: 'Camp Area', ward: 'Ward 04 (Camp Area)', lat: 20.9378, lng: 77.7689 },
  { name: 'Gadge Nagar', ward: 'Ward 29 (Gadge Nagar)', lat: 20.9504, lng: 77.7551 },
  { name: 'Sai Nagar', ward: 'Ward 16 (Sai Nagar)', lat: 20.9032, lng: 77.7468 },
  { name: 'Badnera Station Rd', ward: 'Ward 25 (Badnera)', lat: 20.8676, lng: 77.7347 },
];

export const COMPLAINT_CATEGORIES = [
  {
    value: 'Potholes',
    label: 'Potholes & Road Damage',
    department: 'Road Maintenance',
    icon: 'construction',
    iconBg: 'bg-light-error-container text-light-on-error-container',
    description: 'Deep craters, broken asphalt, damaged speed breakers',
  },
  {
    value: 'Garbage overflow',
    label: 'Garbage Overflow',
    department: 'Sanitation Dept',
    icon: 'trash-2',
    iconBg: 'bg-light-priority-high-container text-light-on-priority-high-container',
    description: 'Uncollected waste bins, illegal dumping, blocked footpaths',
  },
  {
    value: 'Broken streetlights',
    label: 'Broken Streetlights',
    department: 'Electricity Dept',
    icon: 'lightbulb-off',
    iconBg: 'bg-light-priority-medium-container text-light-on-priority-medium-container',
    description: 'Dark stretches, flickering poles, damaged feeder boxes',
  },
  {
    value: 'Water leakage',
    label: 'Water Leakage',
    department: 'Water Supply Dept',
    icon: 'droplets',
    iconBg: 'bg-light-secondary-container text-light-on-secondary-container',
    description: 'Main pipeline bursts, leaking valves, road flooding',
  },
  {
    value: 'Drainage problems',
    label: 'Drainage Problems',
    department: 'Drainage Dept',
    icon: 'waves',
    iconBg: 'bg-light-surface-container-low text-light-primary',
    description: 'Clogged storm drains, sewage overflow, waterlogging',
  },
  {
    value: 'Other issues',
    label: 'Other Civic Hazards',
    department: 'Civic Hazards Unit',
    icon: 'shield-alert',
    iconBg: 'bg-light-surface-container-low text-light-on-surface-variant',
    description: 'Fallen trees, open manholes, damaged civic signage',
  },
];

export const COMPLAINT_STATUSES = [
  'Pending',
  'Verified',
  'In Progress',
  'Resolved',
  'Rejected',
];

export const PRIORITY_TIERS = ['Critical', 'High', 'Medium', 'Low'];

export function getTierMeta(scoreOrTier) {
  let tier = scoreOrTier;
  if (typeof scoreOrTier === 'number') {
    if (scoreOrTier >= 80) tier = 'Critical';
    else if (scoreOrTier >= 60) tier = 'High';
    else if (scoreOrTier >= 40) tier = 'Medium';
    else tier = 'Low';
  }
  switch (tier) {
    case 'Critical':
      return {
        label: 'Critical',
        badgeClass: 'bg-light-error-container text-light-on-error-container',
        dotClass: 'bg-light-error',
        markerColor: '#BF0715',
      };
    case 'High':
      return {
        label: 'High',
        badgeClass: 'bg-light-priority-high-container text-light-on-priority-high-container',
        dotClass: 'bg-light-priority-high',
        markerColor: '#C2410C',
      };
    case 'Medium':
      return {
        label: 'Medium',
        badgeClass: 'bg-light-priority-medium-container text-light-on-priority-medium-container',
        dotClass: 'bg-light-priority-medium',
        markerColor: '#A16207',
      };
    default:
      return {
        label: 'Low',
        badgeClass: 'bg-light-priority-low-container text-light-on-priority-low-container',
        dotClass: 'bg-light-priority-low',
        markerColor: '#15803D',
      };
  }
}

export function getStatusMeta(status) {
  switch (status) {
    case 'Verified':
      return 'bg-light-priority-high-container text-light-on-priority-high-container';
    case 'In Progress':
      return 'bg-light-secondary-container text-light-on-secondary-container';
    case 'Resolved':
      return 'bg-light-priority-low-container text-light-on-priority-low-container';
    case 'Rejected':
      return 'bg-light-error-container text-light-on-error-container';
    default:
      return 'bg-light-priority-medium-container text-light-on-priority-medium-container';
  }
}

export function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}
