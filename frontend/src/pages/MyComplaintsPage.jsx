import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, PlusCircle, MapPin, ThumbsUp, ArrowRight, FileText } from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import { PriorityBadge, StatusBadge } from '../components/Badges';
import { useComplaints } from '../hooks/useComplaints';
import { COMPLAINT_STATUSES, formatDate } from '../lib/constants';

export default function MyComplaintsPage() {
  const { complaints, loading } = useComplaints({ mineOnly: true, orderBy: 'recent' });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.reference_id.toLowerCase().includes(q) &&
        !c.address.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter]);

  return (
    <CitizenLayout>
      <div className="flex flex-col gap-gutter-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div>
            <h1 className="font-headline text-headline-lg text-light-on-surface">My Complaints</h1>
            <p className="font-body text-body-md text-light-on-surface-variant mt-1">
              Full history and live municipal tracking of all issues submitted from your account.
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
          >
            <PlusCircle className="w-4 h-4" /> Report New Issue
          </Link>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md flex flex-col sm:flex-row gap-gutter-sm">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-light-outline absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by reference ID, title, or address..."
              className="w-full pl-9 rounded border-light-outline-variant text-body-md"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="rounded border-light-outline-variant text-body-md sm:w-52"
          >
            <option value="all">All Statuses</option>
            {COMPLAINT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
            Loading your complaints...
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center flex flex-col items-center gap-3">
            <FileText className="w-8 h-8 text-light-outline" />
            <p className="font-title text-title-md text-light-on-surface">No complaints found</p>
            <p className="font-body text-body-sm text-light-on-surface-variant">
              {complaints.length === 0
                ? 'You have not submitted any civic complaints yet.'
                : 'Try clearing your search or status filter.'}
            </p>
          </div>
        ) : (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                  <tr>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Ref ID</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Issue &amp; Location</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Priority</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Status</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Upvotes</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Date</th>
                    <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {filtered.map((c) => (
                    <tr key={c.id} className="hover:bg-light-surface-container-low">
                      <td className="px-gutter-md py-3 font-mono text-mono-md text-light-primary whitespace-nowrap">
                        {c.reference_id}
                      </td>
                      <td className="px-gutter-md py-3">
                        <p className="font-label text-label-md text-light-on-surface">{c.title}</p>
                        <p className="font-body text-body-sm text-light-on-surface-variant flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {c.ward} • {c.category}
                        </p>
                      </td>
                      <td className="px-gutter-md py-3 whitespace-nowrap">
                        <PriorityBadge score={c.priority_score} tier={c.priority_tier} />
                      </td>
                      <td className="px-gutter-md py-3 whitespace-nowrap">
                        <StatusBadge status={c.status} />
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
                          to={`/complaints/${c.id}`}
                          className="inline-flex items-center gap-1 font-label text-label-md text-light-primary hover:underline"
                        >
                          Track <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </CitizenLayout>
  );
}
