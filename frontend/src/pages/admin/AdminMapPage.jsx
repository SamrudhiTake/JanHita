import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import NagpurMap from '../../components/NagpurMap';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { useComplaints } from '../../hooks/useComplaints';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, PRIORITY_TIERS, NAGPUR_CENTER } from '../../lib/constants';

export default function AdminMapPage() {
  const { complaints } = useComplaints({ orderBy: 'priority' });
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    return complaints.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (tierFilter !== 'all' && c.priority_tier !== tierFilter) return false;
      return true;
    });
  }, [complaints, categoryFilter, statusFilter, tierFilter]);

  const active = selected ? filtered.find((c) => c.id === selected.id) || filtered[0] : filtered[0];

  return (
    <AdminLayout title="City Complaint Map">
      {/* Filters */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
        <div className="flex flex-wrap gap-gutter-sm">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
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
            className="rounded border-light-outline-variant text-body-md"
          >
            <option value="all">All Priority Tiers</option>
            {PRIORITY_TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-label-sm font-label text-light-on-surface-variant">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-light-error" /> Critical
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-light-priority-high" /> High
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-light-priority-medium" /> Medium
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-light-priority-low" /> Resolved
          </span>
        </div>
      </section>

      {/* Map + Inspector */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-8">
          <NagpurMap
            complaints={filtered}
            center={active ? [active.latitude, active.longitude] : NAGPUR_CENTER}
            zoom={13}
            heightClass="h-[520px]"
            onSelectComplaint={(c) => setSelected(c)}
          />
        </div>

        <div className="lg:col-span-4 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-4">
          {active ? (
            <>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="font-mono text-mono-md text-light-primary">{active.reference_id}</span>
                  <StatusBadge status={active.status} />
                </div>
                {active.photo_url && (
                  <img
                    src={active.photo_url}
                    alt={active.title}
                    className="w-full h-44 object-cover rounded border border-light-outline-variant mb-3"
                  />
                )}
                <div className="mb-2">
                  <PriorityBadge score={active.priority_score} tier={active.priority_tier} />
                </div>
                <h2 className="font-title text-title-md text-light-on-surface">{active.title}</h2>
                <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                  {active.address} • {active.ward}
                </p>
                <p className="font-body text-body-sm text-light-on-surface mt-2">{active.description}</p>
              </div>
              <Link
                to={`/admin/complaints/${active.id}`}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
              >
                Open Resolution Controls <ArrowRight className="w-4 h-4" />
              </Link>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12 text-light-on-surface-variant">
              <MapPin className="w-8 h-8 text-light-outline mb-2" />
              <p className="font-body text-body-md">No complaints match your map filters.</p>
            </div>
          )}
        </div>
      </section>
    </AdminLayout>
  );
}
