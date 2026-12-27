import { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import AdminLayout from '../../components/AdminLayout';
import { useComplaints, useDepartments } from '../../hooks/useComplaints';
import { COMPLAINT_CATEGORIES, PRIORITY_TIERS } from '../../lib/constants';

const TIER_COLORS = {
  Critical: '#BF0715',
  High: '#C2410C',
  Medium: '#A16207',
  Low: '#15803D',
};

export default function AdminAnalyticsPage() {
  const { complaints, loading } = useComplaints();
  const { departments } = useDepartments();

  const metrics = useMemo(() => {
    const total = complaints.length;
    const resolved = complaints.filter((c) => c.status === 'Resolved');
    const rate = total > 0 ? ((resolved.length / total) * 100).toFixed(1) : '0.0';

    let avgResolutionHours = 0;
    const timed = resolved.filter((r) => r.resolved_at && r.created_at);
    if (timed.length > 0) {
      avgResolutionHours =
        timed.reduce((s, r) => s + Math.max(0, (new Date(r.resolved_at) - new Date(r.created_at)) / 3600000), 0) /
        timed.length;
    }

    const avgPriority =
      total > 0 ? (complaints.reduce((s, c) => s + c.priority_score, 0) / total).toFixed(1) : '0.0';

    return { total, resolvedCount: resolved.length, rate, avgResolutionHours: avgResolutionHours.toFixed(1), avgPriority };
  }, [complaints]);

  const deptChartData = useMemo(() => {
    return departments.map((d) => {
      const assigned = complaints.filter((c) => c.department_id === d.id);
      const active = assigned.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
      const resolved = assigned.filter((c) => c.status === 'Resolved').length;
      return {
        name: d.name.replace(' Dept', ''),
        active,
        resolved,
      };
    });
  }, [departments, complaints]);

  const tierPieData = useMemo(() => {
    return PRIORITY_TIERS.map((tier) => ({
      name: tier,
      value: complaints.filter((c) => c.priority_tier === tier).length,
      color: TIER_COLORS[tier],
    })).filter((d) => d.value > 0);
  }, [complaints]);

  const categoryPerformance = useMemo(() => {
    return COMPLAINT_CATEGORIES.map((cat) => {
      const list = complaints.filter((c) => c.category === cat.value);
      const resolved = list.filter((c) => c.status === 'Resolved').length;
      const active = list.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
      const rate = list.length > 0 ? Math.round((resolved / list.length) * 100) : 0;
      return { label: cat.label, total: list.length, active, resolved, rate };
    });
  }, [complaints]);

  return (
    <AdminLayout title="Analytics & Performance">
      {/* Top KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <p className="font-label text-label-sm text-light-on-surface-variant">Total Complaints</p>
          <p className="font-headline text-headline-lg text-light-primary tabular-nums mt-1">
            {loading ? '—' : metrics.total}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <p className="font-label text-label-sm text-light-on-surface-variant">City Resolution Rate</p>
          <p className="font-headline text-headline-lg text-light-priority-low tabular-nums mt-1">
            {loading ? '—' : `${metrics.rate}%`}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <p className="font-label text-label-sm text-light-on-surface-variant">Avg Resolution Time</p>
          <p className="font-headline text-headline-lg text-light-secondary tabular-nums mt-1">
            {loading ? '—' : `${metrics.avgResolutionHours} hrs`}
          </p>
        </div>
        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <p className="font-label text-label-sm text-light-on-surface-variant">Mean Priority Score</p>
          <p className="font-headline text-headline-lg text-light-on-surface tabular-nums mt-1">
            {loading ? '—' : `${metrics.avgPriority} / 100`}
          </p>
        </div>
      </section>

      {/* Department Workload & Priority Tier Pie */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        <div className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg">
          <h2 className="font-title text-title-md text-light-on-surface mb-4">Department Resolution Performance</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deptChartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#475569' }} />
                <Tooltip />
                <Bar dataKey="active" name="Active" fill="#C2410C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#15803D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col">
          <h2 className="font-title text-title-md text-light-on-surface mb-4">Priority Tier Distribution</h2>
          {tierPieData.length === 0 ? (
            <div className="flex-1 flex items-center justify-center font-body text-body-sm text-light-on-surface-variant">
              No complaints recorded yet.
            </div>
          ) : (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={tierPieData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                    {tierPieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
          <div className="flex flex-wrap justify-center gap-4 pt-2 text-label-sm font-label">
            {tierPieData.map((t) => (
              <span key={t.name} className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: t.color }} />
                {t.name} ({t.value})
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Category Table */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md overflow-hidden">
        <div className="px-gutter-lg py-gutter-md border-b border-light-outline-variant">
          <h2 className="font-title text-title-md text-light-on-surface">Category-wise Resolution Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-surface-container-low border-b border-light-outline-variant">
              <tr>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Category</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Total</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Active</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Resolved</th>
                <th className="px-gutter-md py-3 font-label text-label-md text-light-on-surface-variant">Resolution Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {categoryPerformance.map((row) => (
                <tr key={row.label} className="hover:bg-light-surface-container-low">
                  <td className="px-gutter-md py-3 font-label text-label-md text-light-on-surface">{row.label}</td>
                  <td className="px-gutter-md py-3 tabular-nums font-body text-body-md">{row.total}</td>
                  <td className="px-gutter-md py-3 tabular-nums font-body text-body-md text-light-priority-high">
                    {row.active}
                  </td>
                  <td className="px-gutter-md py-3 tabular-nums font-body text-body-md text-light-priority-low">
                    {row.resolved}
                  </td>
                  <td className="px-gutter-md py-3 tabular-nums font-label text-label-md">{row.rate}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AdminLayout>
  );
}
