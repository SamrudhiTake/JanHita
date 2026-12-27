import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  Upload,
  CheckCircle2,
  MapPin,
  User,
  Image as ImageIcon,
  Loader2,
  Mic,
} from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import NagpurMap from '../../components/NagpurMap';
import { PriorityBadge, StatusBadge, CategoryBadge } from '../../components/Badges';
import { useDepartments } from '../../hooks/useComplaints';
import { useToast } from '../../contexts/ToastContext';
import { COMPLAINT_STATUSES, formatDateTime } from '../../lib/constants';
import { apiFetch, uploadPhoto } from '../../lib/api';

export default function AdminComplaintDetailPage() {
  const { id } = useParams();
  const { departments } = useDepartments();
  const { addToast } = useToast();

  const [complaint, setComplaint] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [loading, setLoading] = useState(true);

  const [status, setStatus] = useState('Pending');
  const [departmentId, setDepartmentId] = useState('');
  const [verifiedSeverity, setVerifiedSeverity] = useState(20);
  const [verifiedSafetyRisk, setVerifiedSafetyRisk] = useState(15);
  const [officialRemarks, setOfficialRemarks] = useState('');
  const [resolutionFile, setResolutionFile] = useState(null);
  const [resolutionPreview, setResolutionPreview] = useState('');
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch(`/api/complaints/${id}`);
      const cData = data.complaint;
      if (cData) {
        setComplaint(cData);
        setStatus(cData.status);
        setDepartmentId(cData.department_id || '');
        setVerifiedSeverity(cData.verified_severity);
        setVerifiedSafetyRisk(cData.verified_safety_risk);
        setOfficialRemarks(cData.official_remarks || '');
        setResolutionPreview(cData.resolution_photo_url || '');
      }
      setUpdates(data.updates || []);
    } catch {
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleResolutionPhotoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      addToast('Only JPG, PNG, or WEBP files are allowed.', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      addToast('Resolution image must be under 5 MB.', 'error');
      return;
    }
    setResolutionFile(file);
    setResolutionPreview(URL.createObjectURL(file));
  };

  const handleSaveUpdate = async (markResolved = false) => {
    if (!complaint) return;
    setSaving(true);
    try {
      let resolutionPhotoUrl = complaint.resolution_photo_url;
      if (resolutionFile) {
        resolutionPhotoUrl = await uploadPhoto(resolutionFile);
      }

      const nextStatus = markResolved ? 'Resolved' : status;
      await apiFetch(`/api/complaints/${complaint.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          departmentId: departmentId || null,
          verifiedSeverity,
          verifiedSafetyRisk,
          isSeverityVerified: true,
          officialRemarks: officialRemarks.trim() || null,
          resolutionPhotoUrl,
        }),
      });

      setResolutionFile(null);
      addToast(
        markResolved
          ? `${complaint.reference_id} marked as Resolved and citizen notified!`
          : `${complaint.reference_id} updated successfully.`,
        'success'
      );
      await loadData();
    } catch (err) {
      addToast(err.message || 'Failed to update complaint.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AdminLayout title="Complaint Resolution">
        <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
          Loading complaint details...
        </div>
      </AdminLayout>
    );
  }

  if (!complaint) {
    return (
      <AdminLayout title="Complaint Resolution">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center">
          <p className="font-title text-title-md text-light-on-surface">Complaint not found.</p>
          <Link to="/admin/complaints" className="font-label text-label-md text-light-primary hover:underline mt-2 inline-block">
            Back to All Complaints
          </Link>
        </div>
      </AdminLayout>
    );
  }

  const previewScore = Math.min(
    100,
    verifiedSeverity + verifiedSafetyRisk + complaint.upvote_points + complaint.duration_points
  );

  return (
    <AdminLayout title={`Manage ${complaint.reference_id}`}>
      <div className="flex items-center justify-between">
        <Link
          to="/admin/complaints"
          className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Complaints
        </Link>
        <Link
          to={`/complaints/${complaint.id}`}
          className="font-label text-label-md text-light-secondary hover:underline"
        >
          View Citizen Tracking Page →
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Left: Issue Details, Photos, Map & Audit Log */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-mono-md text-light-primary">{complaint.reference_id}</span>
              <PriorityBadge score={complaint.priority_score} tier={complaint.priority_tier} />
              <StatusBadge status={complaint.status} />
              <CategoryBadge category={complaint.category} />
              {complaint.reopen_count > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-label-sm">
                  Reopened ×{complaint.reopen_count}
                </span>
              )}
              {complaint.citizen_verification_status === 'confirmed_fixed' && (
                <span className="px-2.5 py-0.5 rounded-full bg-light-priority-low-container text-light-on-priority-low-container font-label text-label-sm">
                  Confirmed Fixed by Citizen
                </span>
              )}
            </div>
            <h2 className="font-headline text-headline-md text-light-on-surface">{complaint.title}</h2>
            <p className="font-body text-body-md text-light-on-surface">{complaint.description}</p>
            {complaint.voice_note_url && (
              <div className="p-3 rounded bg-light-secondary-container/40 border border-light-secondary flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-secondary-container">
                  <Mic className="w-4 h-4" /> Citizen Voice Note ({complaint.voice_language || 'Audio'})
                </span>
                <audio controls src={complaint.voice_note_url} className="h-9 flex-1 min-w-[200px]" />
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-light-outline-variant text-body-sm text-light-on-surface-variant">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
                <span>
                  {complaint.address} ({complaint.ward})
                </span>
              </div>
              <div className="flex items-start gap-2">
                <User className="w-4 h-4 text-light-primary shrink-0 mt-0.5" />
                <span>
                  Reported by <strong className="text-light-on-surface">{complaint.profiles?.full_name || 'Citizen'}</strong>
                  {complaint.profiles?.email ? ` (${complaint.profiles.email})` : ''}
                </span>
              </div>
            </div>
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
            <h3 className="font-title text-title-md text-light-on-surface mb-3">Before &amp; After Photographs</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Citizen Report (Before)
                </span>
                {complaint.photo_url ? (
                  <img
                    src={complaint.photo_url}
                    alt="Before"
                    className="w-full h-48 object-cover rounded border border-light-outline-variant"
                  />
                ) : (
                  <div className="w-full h-48 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-outline">
                    <ImageIcon className="w-6 h-6" />
                  </div>
                )}
              </div>
              <div>
                <span className="font-label text-label-sm text-light-on-surface-variant block mb-1">
                  Resolution Proof (After)
                </span>
                {resolutionPreview ? (
                  <img
                    src={resolutionPreview}
                    alt="After"
                    className="w-full h-48 object-cover rounded border border-light-priority-low"
                  />
                ) : (
                  <div className="w-full h-48 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center text-light-on-surface-variant text-body-sm">
                    Upload resolution photo →
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
            <h3 className="font-title text-title-md text-light-on-surface mb-3">Location</h3>
            <NagpurMap
              complaints={[complaint]}
              center={[complaint.latitude, complaint.longitude]}
              zoom={15}
              heightClass="h-[240px]"
            />
          </section>

          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
            <h3 className="font-title text-title-md text-light-on-surface mb-3">Audit Timeline</h3>
            <ol className="flex flex-col gap-3 border-l-2 border-light-outline-variant pl-4 ml-2">
              {updates.map((u) => (
                <li key={u.id} className="relative">
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-light-primary" />
                  <div className="flex items-center justify-between gap-2">
                    <StatusBadge status={u.new_status} />
                    <span className="text-xs text-light-outline">{formatDateTime(u.created_at)}</span>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface mt-1">{u.remarks}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>

        {/* Right: Admin Verification & Resolution Controls */}
        <aside className="lg:col-span-5 flex flex-col gap-gutter-lg">
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md sticky top-20">
            <div className="flex items-center justify-between border-b border-light-outline-variant pb-3">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Admin Resolution Panel</h2>
              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                Score: {previewScore}/100
              </span>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Workflow Status</span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded border-light-outline-variant text-body-md"
              >
                {COMPLAINT_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Assign Municipal Department</span>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="rounded border-light-outline-variant text-body-md"
              >
                <option value="">Unassigned</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>
            </label>

            <div className="p-3 rounded bg-light-surface border border-light-outline-variant flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-body-sm">
                  <span className="font-label">Verified Severity (0–40)</span>
                  <span className="font-mono tabular-nums">{verifiedSeverity}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={40}
                  value={verifiedSeverity}
                  onChange={(e) => setVerifiedSeverity(Number(e.target.value))}
                  className="accent-light-primary"
                />
              </label>

              <label className="flex flex-col gap-1">
                <div className="flex justify-between text-body-sm">
                  <span className="font-label">Verified Public Safety Risk (0–30)</span>
                  <span className="font-mono tabular-nums">{verifiedSafetyRisk}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={verifiedSafetyRisk}
                  onChange={(e) => setVerifiedSafetyRisk(Number(e.target.value))}
                  className="accent-light-secondary"
                />
              </label>

              <div className="flex justify-between text-xs text-light-on-surface-variant pt-1 border-t border-light-outline-variant">
                <span>Upvotes: {complaint.upvote_points}/20</span>
                <span>Pending Duration: {complaint.duration_points}/10</span>
              </div>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Official Remarks</span>
              <textarea
                rows={3}
                value={officialRemarks}
                onChange={(e) => setOfficialRemarks(e.target.value)}
                placeholder="Add crew dispatch notes, inspection findings, or resolution summary..."
                className="rounded border-light-outline-variant text-body-md"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-light-on-surface">Upload Resolution Photograph</span>
              <label className="border border-dashed border-light-outline-variant rounded p-3 flex items-center justify-center gap-2 cursor-pointer hover:border-light-secondary bg-light-surface text-body-sm font-label text-light-primary">
                <Upload className="w-4 h-4" />
                <span>{resolutionFile ? resolutionFile.name : 'Choose After-Repair Photo (JPG/PNG/WEBP)'}</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleResolutionPhotoChange}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveUpdate(false)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
              >
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                Save Changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveUpdate(true)}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded bg-light-priority-low text-light-on-priority-low font-label text-label-md hover:opacity-90 disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" />
                Mark Resolved
              </button>
            </div>
          </section>
        </aside>
      </div>
    </AdminLayout>
  );
}
