import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Landmark,
  PlusCircle,
  MapPin,
  Megaphone,
  Search,
  AlertOctagon,
  ArrowRight,
  Camera,
  Gauge,
  CheckCheck,
  X,
  ThumbsUp,
  Mic,
} from 'lucide-react';
import { useComplaints } from '../hooks/useComplaints';
import { useAuth } from '../contexts/AuthContext';
import { COMPLAINT_CATEGORIES, NAGPUR_CENTER, formatDate } from '../lib/constants';
import { PriorityBadge, StatusBadge, CategoryIcon } from '../components/Badges';
import NagpurMap from '../components/NagpurMap';
import ConfigNotice from '../components/ConfigNotice';
import { apiFetch } from '../lib/api';

export default function LandingPage() {
  const { user, isAdmin } = useAuth();
  const { complaints, loading } = useComplaints({ orderBy: 'priority' });
  const [selectedPin, setSelectedPin] = useState(null);
  const [trackModalOpen, setTrackModalOpen] = useState(false);
  const [trackRefInput, setTrackRefInput] = useState('');
  const [trackResult, setTrackResult] = useState(null);
  const [trackSearching, setTrackSearching] = useState(false);
  const [trackError, setTrackError] = useState('');
  const navigate = useNavigate();

  const stats = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === 'Resolved').length;
    const active = complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
    const rate = total > 0 ? ((resolved / total) * 100).toFixed(1) : '0.0';
    return { total, resolved, active, rate };
  }, [complaints]);

  const topPriority = useMemo(() => {
    return (
      complaints.find((c) => c.status !== 'Resolved' && c.status !== 'Rejected') ||
      complaints[0] ||
      null
    );
  }, [complaints]);

  const activePin = selectedPin || topPriority;

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const c of complaints) {
      if (c.status !== 'Resolved' && c.status !== 'Rejected') {
        counts[c.category] = (counts[c.category] || 0) + 1;
      }
    }
    return counts;
  }, [complaints]);

  const handleLookupComplaint = async (e) => {
    e.preventDefault();
    const ref = trackRefInput.trim().toUpperCase();
    if (!ref) return;
    setTrackError('');
    setTrackResult(null);

    setTrackSearching(true);
    try {
      const data = await apiFetch(`/api/complaints/lookup/${encodeURIComponent(ref)}`);
      setTrackResult(data.complaint);
    } catch {
      setTrackError(`No complaint found for "${ref}". Check your reference ID (e.g. AMT-2026-0418).`);
    } finally {
      setTrackSearching(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ConfigNotice />

      {/* Public Header */}
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
              <Landmark className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <span className="font-title text-title-md text-light-primary block leading-none">CivicPulse</span>
              <span className="hidden sm:block font-label text-label-sm text-light-secondary">Amravati Municipal Portal</span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-gutter-lg" aria-label="Primary">
            <a href="#categories" className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">
              Categories
            </a>
            <a href="#how-it-works" className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">
              How It Works
            </a>
            <a href="#nagpur-map" className="font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change">
              Live Map
            </a>
            <Link
              to={isAdmin ? '/admin' : '/admin/login'}
              className="font-label text-label-lg text-light-secondary hover:text-light-primary transition-colors duration-state-change"
            >
              Admin Portal
            </Link>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to={user ? '/citizen' : '/login'}
              className="inline-flex items-center justify-center px-2.5 py-1.5 sm:px-gutter-md sm:py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
            >
              <span className="font-label text-label-md">{user ? 'Citizen Portal' : 'Citizen Login'}</span>
            </Link>
            <Link
              to="/report"
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 sm:px-gutter-md sm:py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <PlusCircle className="hidden sm:inline-block w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-md">Report Issue</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-light-surface-container-lowest border-b border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
            <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
              <div className="inline-flex items-center gap-2 self-start px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="font-label text-label-md">Amravati Municipal Corporation — Smart Triage</span>
              </div>

              <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">
                Report local issues. Build a better city.
              </h1>

              <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
                Submit potholes, streetlight outages, water leaks, and sanitation issues in seconds. CivicPulse automatically prioritizes public safety hazards and tracks every resolution with municipal departments.
              </p>

              <div className="flex flex-wrap items-center gap-gutter-md">
                <Link
                  to="/report"
                  className="inline-flex items-center justify-center gap-2 px-gutter-lg py-3 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <Megaphone className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-label-lg">Report an Issue</span>
                </Link>
                <Link
                  to="/report?mode=voice"
                  className="inline-flex items-center justify-center gap-2 px-gutter-lg py-3 rounded bg-light-secondary text-light-on-secondary hover:opacity-90 transition-opacity"
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-label-lg">Speak Complaint (Voice Bot)</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setTrackModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 px-gutter-lg py-3 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                  <span className="font-label text-label-lg">Track Complaint</span>
                </button>
              </div>

              {/* Live City Stats from Database */}
              <div className="grid grid-cols-3 gap-gutter-md pt-gutter-md border-t border-light-outline-variant">
                <div>
                  <p className="font-headline text-headline-lg text-light-primary tabular-nums">
                    {loading ? '—' : stats.total.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">Complaints Reported</p>
                </div>
                <div>
                  <p className="font-headline text-headline-lg text-light-priority-low tabular-nums">
                    {loading ? '—' : stats.resolved.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">Resolved ({stats.rate}%)</p>
                </div>
                <div>
                  <p className="font-headline text-headline-lg text-light-secondary tabular-nums">
                    {loading ? '—' : stats.active.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-light-on-surface-variant">Active in Queue</p>
                </div>
              </div>
            </div>

            {/* Right: Live Priority Spotlight Card */}
            <div className="lg:col-span-5">
              <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-light-on-surface-variant">Top Priority Issue in Amravati</span>
                  {topPriority ? (
                    <PriorityBadge score={topPriority.priority_score} tier={topPriority.priority_tier} />
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-sm">
                      Awaiting reports
                    </span>
                  )}
                </div>

                {topPriority ? (
                  <>
                    {topPriority.photo_url ? (
                      <img
                        src={topPriority.photo_url}
                        alt={topPriority.title}
                        className="w-full h-48 object-cover rounded border border-light-outline-variant"
                      />
                    ) : (
                      <div className="w-full h-44 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center justify-center text-light-on-surface-variant gap-2">
                        <CategoryIcon category={topPriority.category} className="w-8 h-8 text-light-primary" />
                        <span className="font-label text-label-sm">{topPriority.category} • {topPriority.ward}</span>
                      </div>
                    )}
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-mono-md text-light-primary">{topPriority.reference_id}</span>
                        <span className="font-body text-body-sm text-light-on-surface-variant">{topPriority.ward}</span>
                      </div>
                      <h2 className="font-title text-title-md text-light-on-surface mt-1">{topPriority.title}</h2>
                      <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                        Assigned to {topPriority.departments?.name || 'NMC Dept'} • {topPriority.upvote_count} citizen upvotes • {topPriority.status}
                      </p>
                      <div className="mt-3 flex justify-end">
                        <Link
                          to={`/complaints/${topPriority.id}`}
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:text-light-secondary"
                        >
                          Inspect Issue <ArrowRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="py-10 text-center flex flex-col items-center gap-2">
                    <AlertOctagon className="w-8 h-8 text-light-outline" />
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      No active complaints in the database yet. Be the first citizen to report an issue.
                    </p>
                    <Link
                      to="/report"
                      className="mt-2 px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md"
                    >
                      Report an Issue
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Common Civic Categories */}
        <section id="categories" className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-lg text-light-on-surface">Common Civic Categories</h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Select a category to report an issue or inspect active ward reports.
              </p>
            </div>
            <Link to="/report" className="inline-flex items-center gap-1.5 text-light-primary hover:text-light-secondary">
              <span className="font-label text-label-lg">File a new complaint</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
            {COMPLAINT_CATEGORIES.map((cat) => (
              <Link
                key={cat.value}
                to={`/report?cat=${encodeURIComponent(cat.value)}`}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg hover:border-light-secondary transition-colors duration-state-change flex items-start gap-gutter-md h-full"
              >
                <span className={`w-10 h-10 rounded inline-flex items-center justify-center shrink-0 ${cat.iconBg}`}>
                  <CategoryIcon category={cat.value} className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-title text-title-md text-light-on-surface">{cat.label}</h3>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    {categoryCounts[cat.value] || 0} active reports • {cat.department}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* Three-Step Reporting Explanation */}
        <section id="how-it-works" className="bg-light-surface-container-lowest border-y border-light-outline-variant">
          <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section">
            <h2 className="font-headline text-headline-lg text-light-on-surface mb-gutter-lg">How Complaint Reporting Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
                <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
                  <Camera className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3 className="font-title text-title-md text-light-on-surface">Capture Photo &amp; Pin Location</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Snap a photo and auto-detect your Nagpur ward GPS coordinates. CivicPulse checks for nearby duplicates within 100m automatically.
                </p>
              </div>
              <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
                <span className="w-9 h-9 rounded bg-light-secondary text-light-on-secondary inline-flex items-center justify-center">
                  <Gauge className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3 className="font-title text-title-md text-light-on-surface">Smart Priority Scoring</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Issues are scored out of 100 based on verified severity (40), public safety risk (30), citizen upvotes (20), and pending duration (10).
                </p>
              </div>
              <div className="bg-light-surface border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm h-full">
                <span className="w-9 h-9 rounded bg-light-priority-low text-light-on-priority-low inline-flex items-center justify-center">
                  <CheckCheck className="w-4 h-4" aria-hidden="true" />
                </span>
                <h3 className="font-title text-title-md text-light-on-surface">Verified Municipal Resolution</h3>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  Track live department assignment, official updates, and before-and-after repair photos until closure.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Nagpur Nearby Issues Map Preview */}
        <section id="nagpur-map" className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg py-section">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-gutter-md mb-gutter-lg">
            <div>
              <h2 className="font-headline text-headline-lg text-light-on-surface">Nearby Civic Issues — Amravati</h2>
              <p className="font-body text-body-md text-light-on-surface-variant mt-1">
                Click any marker to inspect active complaints across Amravati wards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-md">
              <span className="inline-flex items-center gap-1.5 text-label-sm font-label text-light-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-light-error" /> Critical
              </span>
              <span className="inline-flex items-center gap-1.5 text-label-sm font-label text-light-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-light-priority-high" /> High
              </span>
              <span className="inline-flex items-center gap-1.5 text-label-sm font-label text-light-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-light-priority-medium" /> Medium
              </span>
              <span className="inline-flex items-center gap-1.5 text-label-sm font-label text-light-on-surface-variant">
                <span className="w-2.5 h-2.5 rounded-full bg-light-priority-low" /> Resolved
              </span>
              <Link to="/explore" className="font-label text-label-md text-light-primary hover:underline ml-2">
                Full Map View →
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
            <div className="lg:col-span-8">
              <NagpurMap
                complaints={complaints}
                center={NAGPUR_CENTER}
                zoom={12}
                heightClass="h-[380px]"
                onSelectComplaint={(c) => setSelectedPin(c)}
              />
            </div>

            <div className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
              {activePin ? (
                <>
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-gutter-sm">
                      <span className="font-mono text-mono-md text-light-primary">{activePin.reference_id}</span>
                      <PriorityBadge score={activePin.priority_score} tier={activePin.priority_tier} />
                    </div>
                    {activePin.photo_url ? (
                      <img
                        src={activePin.photo_url}
                        alt={activePin.title}
                        className="w-full h-40 object-cover rounded mb-gutter-md border border-light-outline-variant"
                      />
                    ) : (
                      <div className="w-full h-36 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center mb-gutter-md">
                        <CategoryIcon category={activePin.category} className="w-8 h-8 text-light-primary" />
                      </div>
                    )}
                    <h3 className="font-title text-title-md text-light-on-surface">{activePin.title}</h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                      {activePin.ward} • {activePin.departments?.name || activePin.category}
                    </p>
                    <p className="font-body text-body-md text-light-on-surface-variant mt-2 line-clamp-3">
                      {activePin.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-md border-t border-light-outline-variant">
                    <span className="inline-flex items-center gap-1 font-label text-label-md text-light-on-surface tabular-nums">
                      <ThumbsUp className="w-3.5 h-3.5" /> {activePin.upvote_count} citizen upvotes
                    </span>
                    <Link
                      to={`/complaints/${activePin.id}`}
                      className="inline-flex items-center gap-1 text-light-primary hover:text-light-secondary font-label text-label-lg"
                    >
                      Open Details <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-8 text-light-on-surface-variant">
                  <MapPin className="w-8 h-8 text-light-outline mb-2" />
                  <p className="font-body text-body-md">Select a marker on the map or report an issue to see details here.</p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-light-surface-container-lowest border-t border-light-outline-variant py-gutter-lg">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg flex flex-col sm:flex-row items-center justify-between gap-gutter-md">
          <p className="font-body text-body-sm text-light-on-surface-variant">
            CivicPulse — Amravati Smart Civic Complaint Management System
          </p>
          <div className="flex items-center gap-gutter-lg">
            <Link to="/citizen" className="font-label text-label-md text-light-primary hover:underline">
              Citizen Portal
            </Link>
            <Link to="/explore" className="font-label text-label-md text-light-primary hover:underline">
              Explore Map
            </Link>
            <Link to={isAdmin ? '/admin' : '/admin/login'} className="font-label text-label-md text-light-primary hover:underline">
              Municipal Admin Portal
            </Link>
          </div>
        </div>
      </footer>

      {/* Track Complaint Modal */}
      {trackModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-scrim/50 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
          aria-labelledby="track-modal-title"
        >
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md max-w-md w-full p-gutter-lg shadow-lg">
            <div className="flex items-center justify-between mb-gutter-md">
              <h2 id="track-modal-title" className="font-headline text-headline-sm text-light-on-surface">
                Track Complaint Status
              </h2>
              <button
                type="button"
                onClick={() => setTrackModalOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded text-light-on-surface-variant hover:bg-light-surface-container-low"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLookupComplaint} className="flex gap-gutter-sm">
              <input
                type="text"
                value={trackRefInput}
                onChange={(e) => setTrackRefInput(e.target.value)}
                placeholder="Enter ID (e.g. AMT-2026-0418)"
                className="flex-1 rounded border border-light-outline-variant bg-light-surface-container-lowest px-3 py-2 text-body-md text-light-on-surface"
              />
              <button
                type="submit"
                disabled={trackSearching}
                className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container disabled:opacity-60"
              >
                {trackSearching ? '...' : 'Check'}
              </button>
            </form>

            {trackError && (
              <div className="mt-gutter-md p-gutter-md rounded bg-light-error-container text-light-on-error-container font-body text-body-sm">
                {trackError}
              </div>
            )}

            {trackResult && (
              <div className="mt-gutter-md p-gutter-md rounded bg-light-surface border border-light-outline-variant">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-mono-md text-light-primary">{trackResult.reference_id}</span>
                  <StatusBadge status={trackResult.status} />
                </div>
                <p className="font-title text-title-md text-light-on-surface mt-1">{trackResult.title}</p>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {trackResult.departments?.name || trackResult.category} • Priority Score: {trackResult.priority_score}/100 • {formatDate(trackResult.created_at)}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setTrackModalOpen(false);
                    navigate(`/complaints/${trackResult.id}`);
                  }}
                  className="mt-3 w-full py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
                >
                  View Full Timeline
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
