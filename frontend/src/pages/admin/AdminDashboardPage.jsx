import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import NagpurMap from '../../components/NagpurMap';
import { PriorityBadge, StatusBadge } from '../../components/Badges';
import { useComplaints } from '../../hooks/useComplaints';
import { COMPLAINT_CATEGORIES, NAGPUR_CENTER } from '../../lib/constants';

export default function AdminDashboardPage() {
  const { complaints, loading } = useComplaints({ orderBy: 'priority' });

  const stats = useMemo(() => {
    const total = complaints.length;
    const critical = complaints.filter(
      (c) => c.priority_tier === 'Critical' && c.status !== 'Resolved' && c.status !== 'Rejected'
    ).length;
    const pending = complaints.filter((c) => c.status === 'Pending' || c.status === 'Verified').length;
    const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
    const resolvedRows = complaints.filter((c) => c.status === 'Resolved');
    const resolved = resolvedRows.length;
    const rate = total > 0 ? ((resolved / total) * 100).toFixed(1) : '0.0';

    let avgHrs = '—';
    const validTimes = resolvedRows.filter((r) => r.resolved_at && r.created_at);
    if (validTimes.length > 0) {
      const totalHrs = validTimes.reduce(
        (acc, r) => acc + Math.max(0, (new Date(r.resolved_at) - new Date(r.created_at)) / 3600000),
        0
      );
      avgHrs = `${(totalHrs / validTimes.length).toFixed(1)} hrs`;
    }
    return { total, critical, pending, inProgress, resolved, rate, avgHrs };
  }, [complaints]);

  const weeklyData = useMemo(() => {
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { weekday: 'short' });
      const reported = complaints.filter((c) => (c.created_at || '').slice(0, 10) === key).length;
      const resolved = complaints.filter((c) => (c.resolved_at || '').slice(0, 10) === key).length;
      days.push({ day: label, reported, resolved });
    }
    return days;
  }, [complaints]);

  const categoryBreakdown = useMemo(() => {
    const total = complaints.length || 1;
    const barColors = [
      'bg-light-primary',
      'bg-light-secondary',
      'bg-light-priority-high',
      'bg-light-priority-medium',
      'bg-light-priority-low',
      'bg-light-outline',
    ];
    return COMPLAINT_CATEGORIES.map((cat, idx) => {
      const count = complaints.filter((c) => c.category === cat.value).length;
      const pct = complaints.length > 0 ? Math.round((count / total) * 100) : 0;
      return {
        name: cat.label,
        count,
        pct,
        color: barColors[idx % barColors.length],
      };
    });
  }, [complaints]);

  const highPriorityRows = useMemo(() => {
    return complaints
      .filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected')
      .slice(0, 6);
  }, [complaints]);

  return (
    <AdminLayout title="Municipal Overview">
      {/* KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-6 gap-gutter-md items-stretch">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Total</p>
          <p className="font-headline text-headline-md text-light-on-surface tabular-nums mt-1">
            {loading ? '—' : stats.total}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-error">Critical</p>
          <p className="font-headline text-headline-md text-light-error tabular-nums mt-1">
            {loading ? '—' : stats.critical}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Pending / Verified</p>
          <p className="font-headline text-headline-md text-light-priority-high tabular-nums mt-1">
            {loading ? '—' : stats.pending}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">In Progress</p>
          <p className="font-headline text-headline-md text-light-secondary tabular-nums mt-1">
            {loading ? '—' : stats.inProgress}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Resolved</p>
          <p className="font-headline text-headline-md text-light-priority-low tabular-nums mt-1">
            {loading ? '—' : stats.resolved}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-md">
          <p className="font-label text-label-sm text-light-on-surface-variant">Avg Resolution</p>
          <p className="font-headline text-headline-md text-light-primary tabular-nums mt-1">
            {loading ? '—' : stats.avgHrs}
          </p>
        </div>
      </section>

      {/* Charts Row: Weekly Trends + Category Distribution */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <div className="flex items-center justify-between mb-gutter-md">
            <h2 className="font-title text-title-md text-light-on-surface">Weekly Complaint Trends (Last 7 Days)</h2>
            <span className="font-label text-label-sm text-light-secondary tabular-nums">
              {stats.rate}% Resolution Rate
            </span>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="reported" name="Reported" fill="#022448" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#006A61" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex items-center gap-gutter-lg mt-3 pt-3 border-t border-light-outline-variant text-label-sm font-label text-light-on-surface-variant">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-light-primary" /> Reported
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-light-secondary" /> Resolved
            </span>
          </div>
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between">
          <h2 className="font-title text-title-md text-light-on-surface mb-gutter-md">Category-wise Distribution</h2>
          <div className="flex flex-col gap-3">
            {categoryBreakdown.map((item) => (
              <div key={item.name}>
                <div className="flex justify-between text-body-sm mb-1">
                  <span>{item.name}</span>
                  <span className="font-label tabular-nums">
                    {item.pct}% ({item.count})
                  </span>
                </div>
                <div className="h-2 rounded-full bg-light-surface-container-low overflow-hidden">
                  <div className={`h-full ${item.color}`} style={{ width: `${item.pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* High-Priority Immediate Attention + City Map */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
          <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              High-Priority Issues Requiring Immediate Attention
            </h2>
            <Link to="/admin/priority-queue" className="font-label text-label-md text-light-primary hover:underline">
              Manage Queue
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
                <tr>
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">ID</th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">Issue &amp; Ward</th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">Score</th>
                  <th className="px-gutter-md py-2.5 font-label text-label-md text-light-on-surface-variant">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-light-outline-variant">
                {highPriorityRows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-gutter-md py-8 text-center font-body text-body-sm text-light-on-surface-variant">
                      {loading ? 'Loading priority queue...' : 'No active unresolved complaints.'}
                    </td>
                  </tr>
                ) : (
                  highPriorityRows.map((c) => (
                    <tr key={c.id} className="hover:bg-light-surface-container-low">
                      <td className="px-gutter-md py-3 font-mono text-mono-md text-light-primary whitespace-nowrap">
                        <Link to={`/admin/complaints/${c.id}`} className="hover:underline">
                          {c.reference_id}
                        </Link>
                      </td>
                      <td className="px-gutter-md py-3">
                        <Link to={`/admin/complaints/${c.id}`} className="font-label text-label-md text-light-on-surface hover:text-light-primary block">
                          {c.title}
                        </Link>
                        <div className="font-body text-body-sm text-light-on-surface-variant">
                          {c.ward} • {c.departments?.name || c.category}
                        </div>
                      </td>
                      <td className="px-gutter-md py-3 whitespace-nowrap">
                        <PriorityBadge score={c.priority_score} tier={c.priority_tier} />
                      </td>
                      <td className="px-gutter-md py-3 whitespace-nowrap">
                        <StatusBadge status={c.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">Amravati Ward Hotspot Map</h2>
            <Link to="/admin/map" className="font-label text-label-sm text-light-secondary hover:underline">
              Full Map →
            </Link>
          </div>
          <NagpurMap complaints={complaints} center={NAGPUR_CENTER} zoom={13} heightClass="h-[260px]" />
          <p className="font-body text-body-sm text-light-on-surface-variant">
            Displaying {complaints.length} geocoded civic issues across Amravati wards.
          </p>
        </div>
      </section>
    </AdminLayout>
  );
}
