import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ThumbsUp, MapPin, ArrowRight, Filter, LocateFixed } from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import NagpurMap from '../components/NagpurMap';
import { PriorityBadge, StatusBadge, CategoryIcon } from '../components/Badges';
import { useComplaints } from '../hooks/useComplaints';
import { useToast } from '../contexts/ToastContext';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, PRIORITY_TIERS, AMRAVATI_CENTER, formatDate } from '../lib/constants';

export default function ExploreMapPage() {
  const { complaints, votedIds, loading, toggleUpvote } = useComplaints({ orderBy: 'priority' });
  const { addToast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [mapCenter, setMapCenter] = useState(AMRAVATI_CENTER);
  const [mapZoom, setMapZoom] = useState(13);

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      addToast('Geolocation is not supported by your browser.', 'error');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMapCenter([pos.coords.latitude, pos.coords.longitude]);
        setMapZoom(15);
        addToast('Map centered on your current GPS location.', 'success');
      },
      () => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            setMapCenter([pos.coords.latitude, pos.coords.longitude]);
            setMapZoom(15);
            addToast('Map centered on your current location.', 'success');
          },
          () => addToast('Location access blocked. Showing Amravati center.', 'error'),
          { enableHighAccuracy: false, timeout: 8000 }
        );
      },
      { enableHighAccuracy: true, timeout: 6000 }
    );
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (tierFilter !== 'all' && c.priority_tier !== tierFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.reference_id.toLowerCase().includes(q) &&
        !c.ward.toLowerCase().includes(q) &&
        !c.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, search, categoryFilter, statusFilter, tierFilter]);

  const activeItem = selectedComplaint
    ? filtered.find((c) => c.id === selectedComplaint.id) || filtered[0]
    : filtered[0];

  const handleUpvote = async (id) => {
    try {
      const added = await toggleUpvote(id);
      addToast(added ? 'Upvote recorded. Priority updated.' : 'Upvote removed.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <CitizenLayout>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">Explore Amravati Civic Map</h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Inspect active complaints across Amravati wards, center on your GPS location, and upvote local issues.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLocateMe}
              className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-primary font-label text-label-md hover:bg-light-surface-container-low"
            >
              <LocateFixed className="w-4 h-4" /> My Current Location
            </button>
            <Link
              to="/report"
              className="inline-flex items-center justify-center px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
            >
              + Report New Issue
            </Link>
          </div>
        </div>

        {/* Filters Bar */}
        <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
          <div className="relative">
            <Search className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, ward, street..."
              className="w-full pl-9 rounded border-light-outline-variant text-body-md"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="rounded border-light-outline-variant text-body-md"
          >
            <option value="all">All Categories</option>
            {COMPLAINT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded border-light-outline-variant text-body-md"
          >
            <option value="all">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            aria-label="Filter by priority tier"
            className="rounded border-light-outline-variant text-body-md"
          >
            <option value="all">All Priority Tiers</option>
            {PRIORITY_TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </section>

        {/* Map + Selected Detail Panel */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
          <div className="lg:col-span-8">
            <NagpurMap
              complaints={filtered}
              center={selectedComplaint ? [selectedComplaint.latitude, selectedComplaint.longitude] : mapCenter}
              zoom={mapZoom}
              heightClass="h-[440px]"
              onSelectComplaint={(c) => {
                setSelectedComplaint(c);
                setMapCenter([c.latitude, c.longitude]);
              }}
            />
          </div>

          <div className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-gutter-md">
            {activeItem ? (
              <>
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-mono-md text-light-primary">{activeItem.reference_id}</span>
                    <StatusBadge status={activeItem.status} />
                  </div>
                  {activeItem.photo_url ? (
                    <img
                      src={activeItem.photo_url}
                      alt={activeItem.title}
                      className="w-full h-40 object-cover rounded border border-light-outline-variant mb-3"
                    />
                  ) : (
                    <div className="w-full h-36 rounded bg-light-surface-container-low border border-light-outline-variant flex items-center justify-center mb-3">
                      <CategoryIcon category={activeItem.category} className="w-8 h-8 text-light-primary" />
                    </div>
                  )}
                  <div className="mb-2">
                    <PriorityBadge score={activeItem.priority_score} tier={activeItem.priority_tier} />
                  </div>
                  <h2 className="font-title text-title-md text-light-on-surface">{activeItem.title}</h2>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    {activeItem.ward} • {activeItem.address}
                  </p>
                  <p className="font-body text-body-md text-light-on-surface-variant mt-2 line-clamp-3">
                    {activeItem.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => handleUpvote(activeItem.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border font-label text-label-md ${
                      votedIds.has(activeItem.id)
                        ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                        : 'border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span className="tabular-nums">{activeItem.upvote_count}</span>
                  </button>
                  <Link
                    to={`/complaints/${activeItem.id}`}
                    className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:text-light-secondary"
                  >
                    Full Tracking <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center py-10 text-light-on-surface-variant">
                <Filter className="w-8 h-8 text-light-outline mb-2" />
                <p className="font-body text-body-md">
                  {loading ? 'Loading complaints...' : 'No complaints match your current filters.'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Filtered List Grid */}
        <section className="flex flex-col gap-gutter-md">
          <h2 className="font-headline text-headline-sm text-light-on-surface">
            Matching Civic Issues ({filtered.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
            {filtered.map((c) => {
              const voted = votedIds.has(c.id);
              return (
                <article
                  key={c.id}
                  className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col justify-between gap-3 hover:border-light-secondary transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-mono-md text-light-primary">{c.reference_id}</span>
                      <PriorityBadge score={c.priority_score} tier={c.priority_tier} />
                    </div>
                    <Link to={`/complaints/${c.id}`} className="font-title text-title-md text-light-on-surface hover:text-light-primary block">
                      {c.title}
                    </Link>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-1 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 shrink-0" /> {c.ward}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-light-outline-variant">
                    <StatusBadge status={c.status} />
                    <div className="flex items-center gap-2">
                      <span className="font-body text-xs text-light-outline">{formatDate(c.created_at)}</span>
                      <button
                        type="button"
                        onClick={() => handleUpvote(c.id)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-label-sm font-label ${
                          voted
                            ? 'bg-light-secondary-container text-light-on-secondary-container border-light-secondary'
                            : 'border-light-outline-variant text-light-primary hover:bg-light-surface-container-low'
                        }`}
                      >
                        <ThumbsUp className="w-3 h-3" />
                        <span className="tabular-nums">{c.upvote_count}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </CitizenLayout>
  );
}
