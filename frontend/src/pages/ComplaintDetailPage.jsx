import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  MapPin,
  ThumbsUp,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Wrench,
  Image as ImageIcon,
  Mic,
  ThumbsDown,
  AlertTriangle,
} from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import NagpurMap from '../components/NagpurMap';
import ShareWhatsAppButton from '../components/ShareWhatsAppButton';
import { PriorityBadge, StatusBadge, CategoryBadge } from '../components/Badges';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { apiFetch, getSocket } from '../lib/api';
import { formatDateTime } from '../lib/constants';

const STEPS = ['Pending', 'Verified', 'In Progress', 'Resolved'];

export default function ComplaintDetailPage() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const { addToast } = useToast();

  const [complaint, setComplaint] = useState(null);
  const [updates, setUpdates] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [togglingVote, setTogglingVote] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [showReopenBox, setShowReopenBox] = useState(false);
  const [reopenReason, setReopenReason] = useState('');

  const loadDetails = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiFetch(`/api/complaints/${id}`);
      setComplaint(data.complaint || null);
      setUpdates(data.updates || []);
      setHasVoted(Boolean(data.hasVoted));
    } catch {
      setComplaint(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!id) return;
    const socket = getSocket();
    const handler = () => loadDetails();
    socket.on('complaints:changed', handler);
    return () => {
      socket.off('complaints:changed', handler);
    };
  }, [id, loadDetails]);

  const handleToggleVote = async () => {
    if (!user?.id) {
      addToast('Please sign in to upvote complaints.', 'error');
      return;
    }
    setTogglingVote(true);
    try {
      const res = await apiFetch(`/api/complaints/${id}/vote`, { method: 'POST' });
      addToast(
        res.voted ? 'Upvote recorded! Priority score updated.' : 'Upvote removed.',
        res.voted ? 'success' : 'info'
      );
      await loadDetails();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setTogglingVote(false);
    }
  };

  const handleCitizenVerify = async (action) => {
    if (!user?.id) {
      addToast('Please sign in to confirm or reopen this complaint.', 'error');
      return;
    }
    if (action === 'reopen' && reopenReason.trim().length < 5) {
      addToast('Please briefly explain what is still broken (min 5 characters).', 'error');
      return;
    }
    setVerifying(true);
    try {
      await apiFetch(`/api/complaints/${id}/verify`, {
        method: 'POST',
        body: JSON.stringify({
          action,
          reason: action === 'reopen' ? reopenReason.trim() : undefined,
        }),
      });
      if (action === 'confirm') {
        addToast('Thank you! Marked as confirmed fixed by citizen.', 'success');
      } else {
        addToast('Complaint reopened and escalated to Amravati Municipal admins.', 'info');
        setShowReopenBox(false);
        setReopenReason('');
      }
      await loadDetails();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setVerifying(false);
    }
  };

  if (loading) {
    return (
      <CitizenLayout>
        <div className="py-16 text-center font-body text-body-md text-light-on-surface-variant">
          Loading complaint details...
        </div>
      </CitizenLayout>
    );
  }

  if (!complaint) {
    return (
      <CitizenLayout>
        <div className="max-w-lg mx-auto bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center">
          <h1 className="font-headline text-headline-sm text-light-on-surface">Complaint Not Found</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-2">
            This complaint record does not exist or could not be loaded.
          </p>
          <Link
            to="/explore"
            className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
          >
            <ArrowLeft className="w-4 h-4" /> Explore Complaints
          </Link>
        </div>
      </CitizenLayout>
    );
  }

  const activeStepIdx = STEPS.indexOf(complaint.status);

  return (
    <CitizenLayout>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            to={user ? '/citizen' : '/explore'}
            className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-surface-variant hover:text-light-primary"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          {isAdmin && (
            <Link
              to={`/admin/complaints/${complaint.id}`}
              className="px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
            >
              Open in Admin Resolution View →
            </Link>
          )}
        </div>

        {/* Header Card */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-start justify-between gap-gutter-md">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="font-mono text-mono-md text-light-primary bg-light-surface-container-low px-2.5 py-0.5 rounded">
                  {complaint.reference_id}
                </span>
                <PriorityBadge score={complaint.priority_score} tier={complaint.priority_tier} />
                <StatusBadge status={complaint.status} />
                <CategoryBadge category={complaint.category} />
              </div>
              <h1 className="font-headline text-headline-md text-light-on-surface">{complaint.title}</h1>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1 flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-4 h-4 text-light-secondary" /> {complaint.address} ({complaint.ward})
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-4 h-4" /> Reported {formatDateTime(complaint.created_at)}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={togglingVote}
                onClick={handleToggleVote}
                className={`inline-flex items-center gap-2 px-gutter-md py-2.5 rounded border font-label text-label-lg transition-colors ${
                  hasVoted
                    ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                    : 'border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                <span>{hasVoted ? 'Upvoted' : 'Upvote Issue'}</span>
                <span className="tabular-nums font-mono">({complaint.upvote_count})</span>
              </button>
              <ShareWhatsAppButton complaint={complaint} />
            </div>
          </div>

          <p className="font-body text-body-lg text-light-on-surface">{complaint.description}</p>

          {complaint.voice_note_url && (
            <div className="p-3 rounded bg-light-secondary-container/40 border border-light-secondary flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-1.5 font-label text-label-md text-light-on-secondary-container">
                <Mic className="w-4 h-4" /> Citizen Voice Note ({complaint.voice_language || 'Audio'})
              </span>
              <audio controls src={complaint.voice_note_url} className="h-9 flex-1 min-w-[200px]" />
            </div>
          )}

          {complaint.reopen_count > 0 && (
            <div className="p-3 rounded bg-light-priority-high-container border border-light-priority-high flex items-start gap-2.5 text-light-on-priority-high-container">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-label text-label-md">
                  Reopened by Citizen (×{complaint.reopen_count})
                </p>
                {complaint.reopen_reason && (
                  <p className="font-body text-body-sm mt-0.5">Reason: {complaint.reopen_reason}</p>
                )}
              </div>
            </div>
          )}

          {complaint.status === 'Resolved' && (
            <div className="p-gutter-md rounded border-2 border-light-secondary bg-light-secondary-container/35 flex flex-col gap-3">
              {complaint.citizen_verification_status === 'confirmed_fixed' ? (
                <div className="flex items-center gap-2 text-light-priority-low font-label text-label-lg">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>
                    Confirmed Fixed by Citizen{' '}
                    {complaint.citizen_verified_at
                      ? `(${formatDateTime(complaint.citizen_verified_at)})`
                      : ''}
                  </span>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-title text-title-md text-light-on-surface">
                        Community Verification: Has this issue been fixed?
                      </h3>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        Inspect the After photo or site condition. Reopen if the repair is incomplete.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => handleCitizenVerify('confirm')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-priority-low text-light-on-priority-low font-label text-label-md hover:opacity-90 disabled:opacity-60"
                      >
                        <ThumbsUp className="w-4 h-4" /> Confirm Fixed
                      </button>
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => setShowReopenBox((s) => !s)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded border border-light-error bg-light-surface-container-lowest text-light-error font-label text-label-md hover:bg-light-error-container/40 disabled:opacity-60"
                      >
                        <ThumbsDown className="w-4 h-4" /> Still Broken — Reopen
                      </button>
                    </div>
                  </div>

                  {showReopenBox && (
                    <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-light-outline-variant">
                      <input
                        type="text"
                        value={reopenReason}
                        onChange={(e) => setReopenReason(e.target.value)}
                        placeholder="Describe what is still broken (e.g. pothole refilled poorly)..."
                        className="flex-1 rounded border-light-outline-variant text-body-md"
                      />
                      <button
                        type="button"
                        disabled={verifying}
                        onClick={() => handleCitizenVerify('reopen')}
                        className="px-4 py-2 rounded bg-light-error text-light-on-error font-label text-label-md hover:opacity-90 disabled:opacity-60"
                      >
                        {verifying ? 'Reopening...' : 'Submit Reopen'}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Status Stepper */}
          {complaint.status !== 'Rejected' && (
            <div className="pt-gutter-md border-t border-light-outline-variant">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {STEPS.map((step, i) => {
                  const done = activeStepIdx >= i;
                  const StepIcon =
                    i === 0 ? Clock : i === 1 ? ShieldCheck : i === 2 ? Wrench : CheckCircle2;
                  return (
                    <div
                      key={step}
                      className={`p-3 rounded border flex items-center gap-2.5 ${
                        done
                          ? 'bg-light-secondary-container/60 border-light-secondary text-light-on-secondary-container'
                          : 'bg-light-surface border-light-outline-variant text-light-on-surface-variant'
                      }`}
                    >
                      <StepIcon className="w-4 h-4 shrink-0" />
                      <span className="font-label text-label-md">{step}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4-Part Priority Breakdown */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-gutter-sm">
            <div className="p-3 rounded bg-light-surface border border-light-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant">Severity Score</p>
              <p className="font-headline text-headline-sm text-light-on-surface tabular-nums mt-0.5">
                {complaint.verified_severity} / 40
              </p>
            </div>
            <div className="p-3 rounded bg-light-surface border border-light-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant">Public Safety Risk</p>
              <p className="font-headline text-headline-sm text-light-on-surface tabular-nums mt-0.5">
                {complaint.verified_safety_risk} / 30
              </p>
            </div>
            <div className="p-3 rounded bg-light-surface border border-light-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant">Citizen Upvotes</p>
              <p className="font-headline text-headline-sm text-light-on-surface tabular-nums mt-0.5">
                {complaint.upvote_points} / 20
              </p>
            </div>
            <div className="p-3 rounded bg-light-surface border border-light-outline-variant">
              <p className="font-label text-label-sm text-light-on-surface-variant">Pending Duration</p>
              <p className="font-headline text-headline-sm text-light-on-surface tabular-nums mt-0.5">
                {complaint.duration_points} / 10
              </p>
            </div>
          </div>
        </section>

        {/* Before & After Photos + Map + Department */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
            {/* Before & After Photographs */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
              <h2 className="font-title text-title-md text-light-on-surface mb-gutter-md">
                Before &amp; After Evidence
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block mb-1.5">
                    Reported Condition (Before)
                  </span>
                  {complaint.photo_url ? (
                    <img
                      src={complaint.photo_url}
                      alt="Reported condition"
                      className="w-full h-52 object-cover rounded border border-light-outline-variant"
                    />
                  ) : (
                    <div className="w-full h-52 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center justify-center text-light-on-surface-variant gap-1">
                      <ImageIcon className="w-6 h-6 text-light-outline" />
                      <span className="font-body text-body-sm">No citizen photo attached</span>
                    </div>
                  )}
                </div>
                <div>
                  <span className="font-label text-label-sm text-light-on-surface-variant block mb-1.5">
                    Municipal Resolution (After)
                  </span>
                  {complaint.resolution_photo_url ? (
                    <img
                      src={complaint.resolution_photo_url}
                      alt="Resolved condition"
                      className="w-full h-52 object-cover rounded border border-light-priority-low"
                    />
                  ) : (
                    <div className="w-full h-52 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center justify-center text-light-on-surface-variant gap-1 text-center px-4">
                      <CheckCircle2 className="w-6 h-6 text-light-outline" />
                      <span className="font-body text-body-sm">
                        Resolution photo will appear here once field crew completes repairs.
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Activity Timeline */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
              <h2 className="font-title text-title-md text-light-on-surface mb-gutter-md">
                Official Status Timeline
              </h2>
              {updates.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">No timeline entries yet.</p>
              ) : (
                <ol className="flex flex-col gap-4 border-l-2 border-light-outline-variant pl-4 ml-2">
                  {updates.map((u) => (
                    <li key={u.id} className="relative">
                      <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-light-primary ring-4 ring-light-surface-container-lowest" />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <StatusBadge status={u.new_status} />
                        <span className="font-body text-xs text-light-outline">{formatDateTime(u.created_at)}</span>
                      </div>
                      <p className="font-body text-body-md text-light-on-surface mt-1">{u.remarks}</p>
                      {u.profiles?.full_name && (
                        <p className="font-body text-xs text-light-on-surface-variant mt-0.5">
                          Updated by {u.profiles.full_name} ({u.profiles.role})
                        </p>
                      )}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-lg">
            {/* Department Assignment Card */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-3">
              <h2 className="font-title text-title-md text-light-on-surface">Assigned Department &amp; Remarks</h2>
              <div className="p-3 rounded bg-light-surface border border-light-outline-variant flex items-start gap-2.5">
                <Building2 className="w-5 h-5 text-light-primary shrink-0 mt-0.5" />
                <div>
                  <p className="font-label text-label-md text-light-on-surface">
                    {complaint.departments?.name || 'Pending Department Assignment'}
                  </p>
                  {complaint.departments?.head_name && (
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      Officer in charge: {complaint.departments.head_name}
                    </p>
                  )}
                </div>
              </div>
              {complaint.official_remarks && (
                <div className="p-3 rounded bg-light-secondary-container/50 border border-light-secondary/30">
                  <p className="font-label text-label-sm text-light-on-secondary-container">Latest Official Remark</p>
                  <p className="font-body text-body-sm text-light-on-surface mt-1">{complaint.official_remarks}</p>
                </div>
              )}
            </section>

            {/* Location Map */}
            <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-3">
              <h2 className="font-title text-title-md text-light-on-surface">Verified GPS Location</h2>
              <NagpurMap
                complaints={[complaint]}
                center={[complaint.latitude, complaint.longitude]}
                zoom={15}
                heightClass="h-[260px]"
              />
              <p className="font-mono text-xs text-light-on-surface-variant">
                Coordinates: {complaint.latitude.toFixed(6)}, {complaint.longitude.toFixed(6)}
              </p>
            </section>
          </div>
        </div>
      </div>
    </CitizenLayout>
  );
}
