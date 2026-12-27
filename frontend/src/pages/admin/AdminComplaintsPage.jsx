import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, ArrowRight, ThumbsUp } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { useComplaints, useDepartments } from '../../hooks/useComplaints';
import { COMPLAINT_CATEGORIES, COMPLAINT_STATUSES, PRIORITY_TIERS, formatDate } from '../../lib/constants';

export default function AdminComplaintsPage() {
  const { complaints, loading } = useComplaints({ orderBy: 'priority' });
  const { departments } = useDepartments();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [tierFilter, setTierFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [sortBy, setSortBy] = useState('priority');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = complaints.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (tierFilter !== 'all' && c.priority_tier !== tierFilter) return false;
      if (deptFilter !== 'all' && c.department_id !== deptFilter) return false;
      if (
        q &&
        !c.reference_id.toLowerCase().includes(q) &&
        !c.title.toLowerCase().includes(q) &&
        !c.ward.toLowerCase().includes(q) &&
        !c.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'recent') {
      return [...list].sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    }
    if (sortBy === 'upvotes') {
      return [...list].sort((a, b) => b.upvote_count - a.upvote_count);
    }
    return [...list].sort((a, b) => b.priority_score - a.priority_score);
  }, [complaints, search, categoryFilter, statusFilter, tierFilter, deptFilter, sortBy]);

  return (
    <AdminLayout title="Complaint Management">
      {/* Search & Multi-Facet Filters */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-gutter-sm">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference ID, title, ward..."
            className="w-full pl-9 rounded border-light-outline-variant text-body-md"
          />
        </div>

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
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="rounded border-light-outline-variant text-body-md"
        >
          <option value="all">All Departments</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>

        <div className="flex gap-1">
          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="flex-1 rounded border-light-outline-variant text-body-md"
          >
            <option value="all">All Tiers</option>
            {PRIORITY_TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort complaints"
            className="rounded border-light-outline-variant text-body-md"
          >
            <option value="priority">Priority</option>
            <option value="recent">Newest</option>
            <option value="upvotes">Upvotes</option>
          </select>
        </div>
      </section>

      {/* Complaints Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
          <h2 className="font-title text-title-md text-light-on-surface">
            All Municipal Complaints ({filtered.length})
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Ref ID</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Complaint &amp; Ward</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Department</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Priority</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Upvotes</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Reported</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-gutter-md py-10 text-center font-body text-body-md text-light-on-surface-variant">
                    Loading complaints...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-gutter-md py-10 text-center font-body text-body-md text-light-on-surface-variant">
                    No complaints match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-light-surface-container-low">
                    <td className="px-gutter-md py-3 font-mono text-mono-md text-light-primary whitespace-nowrap">
                      {c.reference_id}
                    </td>
                    <td className="px-gutter-md py-3">
                      <p className="font-label text-label-md text-light-on-surface">{c.title}</p>
                      <p className="font-body text-body-sm text-light-on-surface-variant">
                        {c.ward} • {c.category}
                      </p>
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface whitespace-nowrap">
                      {c.departments?.name || 'Unassigned'}
                    </td>
                    <td className="px-gutter-md py-3 whitespace-nowrap">
                      <PriorityBadge score={c.priority_score} tier={c.priority_tier} />
                    </td>
                    <td className="px-gutter-md py-3 whitespace-nowrap">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={c.status} />
                        {c.reopen_count > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container font-label text-xs">
                            Reopened ×{c.reopen_count}
                          </span>
                        )}
                        {c.citizen_verification_status === 'confirmed_fixed' && (
                          <span className="px-2 py-0.5 rounded-full bg-light-priority-low-container text-light-on-priority-low-container font-label text-xs">
                            Citizen Confirmed
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-gutter-md py-3 font-label text-label-md tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <ThumbsUp className="w-3.5 h-3.5 text-light-secondary" /> {c.upvote_count}
                      </span>
                    </td>
                    <td className="px-gutter-md py-3 font-body text-body-sm text-light-on-surface-variant whitespace-nowrap">
                      {formatDate(c.created_at)}
                    </td>
                    <td className="px-gutter-md py-3 whitespace-nowrap">
                      <Link
                        to={`/admin/complaints/${c.id}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                      >
                        Resolve <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}
