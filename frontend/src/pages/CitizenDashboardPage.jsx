import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  FileText,
  Clock,
  Wrench,
  CheckCircle2,
  MapPin,
  ThumbsUp,
  Info,
  ArrowRight,
  Mic,
} from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import { useAuth } from '../contexts/AuthContext';
import { useComplaints } from '../hooks/useComplaints';
import { useToast } from '../contexts/ToastContext';
import { PriorityBadge, StatusBadge, CategoryIcon } from '../components/Badges';
import ShareWhatsAppButton from '../components/ShareWhatsAppButton';
import { formatDate, formatDateTime } from '../lib/constants';

export default function CitizenDashboardPage() {
  const { user, profile } = useAuth();
  const { complaints, votedIds, loading, toggleUpvote } = useComplaints({ orderBy: 'priority' });
  const { addToast } = useToast();

  const recentUpdates = useMemo(() => {
    return [...complaints]
      .filter((c) => c.official_remarks)
      .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))
      .slice(0, 4)
      .map((c) => ({
        id: c.id,
        new_status: c.status,
        remarks: c.official_remarks,
        created_at: c.updated_at,
        complaints: { reference_id: c.reference_id, title: c.title },
      }));
  }, [complaints]);

  const myComplaints = useMemo(
    () => complaints.filter((c) => c.citizen_id === user?.id),
    [complaints, user?.id]
  );

  const stats = useMemo(() => {
    return {
      total: myComplaints.length,
      pending: myComplaints.filter((c) => c.status === 'Pending' || c.status === 'Verified').length,
      inProgress: myComplaints.filter((c) => c.status === 'In Progress').length,
      resolved: myComplaints.filter((c) => c.status === 'Resolved').length,
    };
  }, [myComplaints]);

  const nearbyActive = useMemo(() => {
    return complaints
      .filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected')
      .slice(0, 4);
  }, [complaints]);

  const handleUpvote = async (id) => {
    try {
      const added = await toggleUpvote(id);
      addToast(added ? 'Upvote recorded. Priority score updated.' : 'Upvote removed.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <CitizenLayout>
      <div className="flex flex-col gap-gutter-xl">
        {/* Welcome + Quick Report CTA */}
        <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">
              Welcome back, {profile?.full_name || user?.email?.split('@')[0] || 'Citizen'}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              {profile?.ward || 'Amravati Municipal Area'} • Track your civic complaints and local updates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Link
              to="/report?mode=voice"
              className="inline-flex items-center justify-center gap-2 px-gutter-md py-2.5 rounded bg-light-secondary text-light-on-secondary hover:opacity-90 transition-opacity"
            >
              <Mic className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Voice Assistant (Speak)</span>
            </Link>
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-2 px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <PlusCircle className="w-4 h-4" aria-hidden="true" />
              <span className="font-label text-label-lg">Quick Report Complaint</span>
            </Link>
          </div>
        </section>

        {/* Summary KPI Cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">Total Complaints</span>
              <span className="w-9 h-9 rounded bg-light-surface-container-low text-light-primary inline-flex items-center justify-center">
                <FileText className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : stats.total}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">Submitted from your account</p>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">Pending / Verified</span>
              <span className="w-9 h-9 rounded bg-light-priority-medium-container text-light-on-priority-medium-container inline-flex items-center justify-center">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : stats.pending}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">Awaiting field crew dispatch</p>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">In Progress</span>
              <span className="w-9 h-9 rounded bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                <Wrench className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : stats.inProgress}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">Assigned to NMC field crews</p>
          </article>

          <article className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-md text-light-on-surface-variant">Resolved</span>
              <span className="w-9 h-9 rounded bg-light-priority-low-container text-light-on-priority-low-container inline-flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              </span>
            </div>
            <p className="font-headline text-headline-lg text-light-on-surface tabular-nums">
              {loading ? '—' : stats.resolved}
            </p>
            <p className="font-body text-body-sm text-light-on-surface-variant">Completed with proof</p>
          </article>
        </section>

        {/* Main Grid: Recent Complaints + Nearby Issues & Updates */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          {/* Your Recent Complaints */}
          <div className="lg:col-span-8 flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-headline-md text-light-on-surface">Your Recent Complaints</h2>
              <div className="flex items-center gap-3">
                <Link to="/my-complaints" className="font-label text-label-md text-light-secondary hover:underline">
                  View All
                </Link>
                <Link to="/report" className="font-label text-label-md text-light-primary hover:underline">
                  + New Report
                </Link>
              </div>
            </div>

            {loading ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
                Loading your complaints...
              </div>
            ) : myComplaints.length === 0 ? (
              <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
                <FileText className="w-9 h-9 text-light-outline" />
                <div>
                  <p className="font-title text-title-md text-light-on-surface">No complaints submitted yet</p>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    Spot a pothole, broken streetlight, or water leak? Report it in under a minute.
                  </p>
                </div>
                <Link
                  to="/report"
                  className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                >
                  Report Your First Issue
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-gutter-md">
                {myComplaints.slice(0, 5).map((c) => (
                  <Link
                    key={c.id}
                    to={`/complaints/${c.id}`}
                    className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col sm:flex-row gap-gutter-md hover:border-light-secondary transition-colors duration-state-change"
                  >
                    {c.photo_url ? (
                      <img
                        src={c.photo_url}
                        alt={c.title}
                        className="w-full sm:w-36 h-28 object-cover rounded shrink-0 border border-light-outline-variant"
                      />
                    ) : (
                      <div className="w-full sm:w-36 h-28 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center shrink-0">
                        <CategoryIcon category={c.category} className="w-7 h-7 text-light-primary" />
                      </div>
                    )}
                    <div className="flex-1 flex flex-col justify-between gap-gutter-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span className="font-mono text-mono-md text-light-primary">{c.reference_id}</span>
                          <h3 className="font-title text-title-md text-light-on-surface mt-0.5">{c.title}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <PriorityBadge score={c.priority_score} tier={c.priority_tier} />
                          <StatusBadge status={c.status} />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant text-body-sm text-light-on-surface-variant">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {c.ward} • {formatDate(c.created_at)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex items-center gap-1 font-label text-light-on-surface tabular-nums">
                            <ThumbsUp className="w-3.5 h-3.5" /> {c.upvote_count} upvotes
                          </span>
                          <ShareWhatsAppButton complaint={c} compact={true} />
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Nearby Issues & Municipal Updates */}
          <aside className="lg:col-span-4 flex flex-col gap-gutter-lg">
            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-headline-sm text-light-on-surface">Active City Issues</h2>
                <Link to="/explore" className="font-label text-label-sm text-light-secondary hover:underline inline-flex items-center gap-1">
                  Explore Map <ArrowRight className="w-3 h-3" />
                </Link>
              </div>

              {nearbyActive.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  No active issues in the queue right now.
                </p>
              ) : (
                <div className="flex flex-col gap-gutter-sm">
                  {nearbyActive.map((c) => {
                    const voted = votedIds.has(c.id);
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded bg-light-surface border border-light-outline-variant flex items-start justify-between gap-2"
                      >
                        <Link to={`/complaints/${c.id}`} className="min-w-0 flex-1">
                          <p className="font-label text-label-md text-light-on-surface hover:text-light-primary truncate">
                            {c.title}
                          </p>
                          <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                            {c.ward} • {c.priority_tier} ({c.priority_score})
                          </p>
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleUpvote(c.id)}
                          aria-label={voted ? 'Remove upvote' : 'Upvote issue'}
                          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded border transition-colors ${
                            voted
                              ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                              : 'border-light-outline-variant bg-light-surface-container-lowest text-light-primary hover:bg-light-surface-container-low'
                          }`}
                        >
                          <ThumbsUp className="w-3.5 h-3.5" />
                          <span className="font-label text-label-sm tabular-nums">{c.upvote_count}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-sm text-light-on-surface">Municipal Updates</h2>
              {recentUpdates.length === 0 ? (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Live department actions will appear here as complaints are processed.
                </p>
              ) : (
                <div className="flex flex-col gap-2">
                  {recentUpdates.map((u) => (
                    <div key={u.id} className="p-3 rounded bg-light-surface-container-low flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-light-secondary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <p className="font-label text-label-sm text-light-primary">
                          {u.complaints?.reference_id} • {u.new_status}
                        </p>
                        <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">
                          {u.remarks}
                        </p>
                        <p className="font-body text-xs text-light-outline mt-1">{formatDateTime(u.created_at)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </section>
      </div>
    </CitizenLayout>
  );
}
