export function defaultSafetyRiskByCategory(category) {
  switch (category) {
    case 'Water leakage':
      return 20;
    case 'Potholes':
      return 18;
    case 'Drainage problems':
      return 16;
    case 'Broken streetlights':
      return 15;
    case 'Garbage overflow':
      return 14;
    default:
      return 12;
  }
}

export function computePriorityFields({
  verifiedSeverity,
  verifiedSafetyRisk,
  upvoteCount,
  createdAt,
  resolvedAt,
}) {
  const sev = Math.min(40, Math.max(0, Number(verifiedSeverity ?? 20)));
  const safety = Math.min(30, Math.max(0, Number(verifiedSafetyRisk ?? 15)));
  const upvotes = Math.max(0, Number(upvoteCount ?? 0));
  const upvotePoints = Math.min(20, upvotes);

  const start = createdAt ? new Date(createdAt).getTime() : Date.now();
  const end = resolvedAt ? new Date(resolvedAt).getTime() : Date.now();
  const hoursPending = Math.max(0, (end - start) / 3600000);
  const durationPoints = Math.min(10, Math.floor(hoursPending / 12));

  const priorityScore = Math.min(100, Math.max(0, sev + safety + upvotePoints + durationPoints));

  let priorityTier = 'Low';
  if (priorityScore >= 80) priorityTier = 'Critical';
  else if (priorityScore >= 60) priorityTier = 'High';
  else if (priorityScore >= 40) priorityTier = 'Medium';

  return {
    verifiedSeverity: sev,
    verifiedSafetyRisk: safety,
    upvotePoints,
    durationPoints,
    priorityScore,
    priorityTier,
  };
}

export function serializeComplaint(c) {
  if (!c) return null;
  const dept =
    c.departmentId && typeof c.departmentId === 'object' && c.departmentId.name
      ? {
          id: c.departmentId._id.toString(),
          name: c.departmentId.name,
          code: c.departmentId.code,
          head_name: c.departmentId.headName,
          contact_email: c.departmentId.contactEmail,
        }
      : null;

  const citizen =
    c.citizenId && typeof c.citizenId === 'object' && c.citizenId.fullName
      ? {
          id: c.citizenId._id.toString(),
          full_name: c.citizenId.fullName,
          email: c.citizenId.email,
          phone: c.citizenId.phone,
          ward: c.citizenId.ward,
        }
      : null;

  return {
    id: c._id.toString(),
    reference_id: c.referenceId,
    citizen_id: citizen ? citizen.id : c.citizenId?.toString(),
    title: c.title,
    description: c.description,
    category: c.category,
    ward: c.ward,
    address: c.address,
    latitude: c.latitude,
    longitude: c.longitude,
    photo_url: c.photoUrl,
    voice_note_url: c.voiceNoteUrl,
    voice_language: c.voiceLanguage,
    resolution_photo_url: c.resolutionPhotoUrl,
    status: c.status,
    department_id: dept ? dept.id : c.departmentId ? c.departmentId.toString() : null,
    departments: dept,
    profiles: citizen,
    reported_severity: c.reportedSeverity,
    verified_severity: c.verifiedSeverity,
    verified_safety_risk: c.verifiedSafetyRisk,
    upvote_count: c.upvoteCount,
    upvote_points: c.upvotePoints,
    duration_points: c.durationPoints,
    priority_score: c.priorityScore,
    priority_tier: c.priorityTier,
    is_severity_verified: c.isSeverityVerified,
    official_remarks: c.officialRemarks,
    resolved_at: c.resolvedAt,
    citizen_verification_status: c.citizenVerificationStatus || 'unverified',
    citizen_verified_at: c.citizenVerifiedAt || null,
    reopen_reason: c.reopenReason || null,
    reopen_count: c.reopenCount || 0,
    created_at: c.createdAt,
    updated_at: c.updatedAt,
  };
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
