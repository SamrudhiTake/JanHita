import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Save, Truck, ArrowRight } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { PriorityBadge, StatusBadge, CategoryIcon } from '../../components/Badges';
import { useComplaints } from '../../hooks/useComplaints';
import { useToast } from '../../contexts/ToastContext';
import { apiFetch } from '../../lib/api';

export default function SmartPriorityQueuePage() {
  const { complaints, loading, refetch } = useComplaints({ orderBy: 'priority' });
  const { addToast } = useToast();

  const [tierFilter, setTierFilter] = useState('all');
  const [draftScores, setDraftScores] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [recalculating, setRecalculating] = useState(false);

  const activeQueue = useMemo(() => {
    return complaints
      .filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected')
      .filter((c) => tierFilter === 'all' || c.priority_tier === tierFilter);
  }, [complaints, tierFilter]);

  const getDraft = (c) => {
    return (
      draftScores[c.id] || {
        severity: c.verified_severity,
        safety: c.verified_safety_risk,
      }
    );
  };

  const setDraftField = (c, field, val) => {
    const current = getDraft(c);
    setDraftScores((prev) => ({
      ...prev,
      [c.id]: { ...current, [field]: Number(val) },
    }));
  };

  const handleSaveVerification = async (c) => {
    const draft = getDraft(c);
    setSavingId(c.id);
    try {
      await apiFetch(`/api/complaints/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          verifiedSeverity: draft.severity,
          verifiedSafetyRisk: draft.safety,
          isSeverityVerified: true,
          status: c.status === 'Pending' ? 'Verified' : c.status,
        }),
      });
      addToast(`${c.reference_id} priority recalculated on server.`, 'success');
      refetch();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleDispatchCrew = async (c) => {
    const draft = getDraft(c);
    setSavingId(c.id);
    try {
      await apiFetch(`/api/complaints/${c.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          verifiedSeverity: draft.severity,
          verifiedSafetyRisk: draft.safety,
          isSeverityVerified: true,
          status: 'In Progress',
          officialRemarks: c.official_remarks || 'Field crew dispatched from Smart Priority Queue.',
        }),
      });
      addToast(`Crew dispatched for ${c.reference_id}.`, 'success');
      refetch();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleRefreshAllDurations = async () => {
    setRecalculating(true);
    try {
      const data = await apiFetch('/api/complaints/recalculate', { method: 'POST' });
      addToast(`Refreshed duration points for ${data.updated ?? 0} active complaints.`, 'success');
      refetch();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setRecalculating(false);
    }
  };

  const filterBtn = (tier, label, activeCls) => (
    <button
      key={tier}
      type="button"
      onClick={() => setTierFilter(tier)}
      className={`px-3 py-1.5 rounded font-label text-label-sm border transition-all ${
        tierFilter === tier
          ? `${activeCls} border-light-primary ring-1 ring-light-primary`
          : `${activeCls} border-transparent opacity-80 hover:opacity-100`
      }`}
    >
      {label}
    </button>
  );

  return (
    <AdminLayout title="Smart Priority Queue">
      {/* Formula & Tier Legend */}
      <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col lg:flex-row lg:items-center justify-between gap-gutter-md">
        <div>
          <h2 className="font-title text-title-md text-light-on-surface">100-Point Priority Calculation</h2>
          <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
            Severity (max 40) + Public Safety Risk (max 30) + Citizen Upvotes (max 20) + Pending Duration (max 10)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {filterBtn('all', 'All Tiers', 'bg-light-primary text-light-on-primary')}
          {filterBtn('Critical', 'Critical (80–100)', 'bg-light-error-container text-light-on-error-container')}
          {filterBtn('High', 'High (60–79)', 'bg-light-priority-high-container text-light-on-priority-high-container')}
          {filterBtn('Medium', 'Medium (40–59)', 'bg-light-priority-medium-container text-light-on-priority-medium-container')}
          {filterBtn('Low', 'Low (0–39)', 'bg-light-priority-low-container text-light-on-priority-low-container')}
          <button
            type="button"
            onClick={handleRefreshAllDurations}
            disabled={recalculating}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface text-light-primary font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${recalculating ? 'animate-spin' : ''}`} />
            Refresh Duration Scores
          </button>
        </div>
      </section>

      {/* Queue List */}
      <section className="flex flex-col gap-gutter-md">
        {loading ? (
          <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
            Loading prioritized complaints...
          </div>
        ) : activeQueue.length === 0 ? (
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-xl text-center font-body text-body-md text-light-on-surface-variant">
            No active unresolved complaints in this priority tier.
          </div>
        ) : (
          activeQueue.map((item) => {
            const draft = getDraft(item);
            const previewTotal = Math.min(
              100,
              draft.severity + draft.safety + item.upvote_points + item.duration_points
            );
            const isModified =
              draft.severity !== item.verified_severity || draft.safety !== item.verified_safety_risk;

            return (
              <article
                key={item.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center"
              >
                <div className="lg:col-span-3">
                  {item.photo_url ? (
                    <img
                      src={item.photo_url}
                      alt={item.title}
                      className="w-full h-36 object-cover rounded border border-light-outline-variant"
                    />
                  ) : (
                    <div className="w-full h-36 rounded bg-light-surface-container-low border border-light-outline-variant flex flex-col items-center justify-center gap-1 text-light-on-surface-variant">
                      <CategoryIcon category={item.category} className="w-8 h-8 text-light-primary" />
                      <span className="font-label text-label-sm">{item.category}</span>
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-mono-md text-light-primary">{item.reference_id}</span>
                    <PriorityBadge score={previewTotal} showScore={false} />
                    <StatusBadge status={item.status} />
                    <span className="font-label text-label-md text-light-on-surface tabular-nums ml-auto">
                      Score: {previewTotal} / 100
                    </span>
                  </div>
                  <Link
                    to={`/admin/complaints/${item.id}`}
                    className="font-title text-title-md text-light-on-surface hover:text-light-primary"
                  >
                    {item.title}
                  </Link>
                  <p className="font-body text-body-sm text-light-on-surface-variant">
                    {item.ward} • {item.departments?.name || item.category}
                  </p>

                  {/* 4-Part Score Breakdown */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-light-outline-variant text-label-sm font-label tabular-nums">
                    <div className="p-2 rounded bg-light-surface">Severity: {draft.severity}/40</div>
                    <div className="p-2 rounded bg-light-surface">Safety: {draft.safety}/30</div>
                    <div className="p-2 rounded bg-light-surface">Upvotes: {item.upvote_points}/20</div>
                    <div className="p-2 rounded bg-light-surface">Pending: {item.duration_points}/10</div>
                  </div>
                </div>

                {/* Interactive Admin Verification Controls */}
                <div className="lg:col-span-4 bg-light-surface border border-light-outline-variant rounded p-gutter-md flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <p className="font-label text-label-md text-light-on-surface">Admin Verification</p>
                    <Link
                      to={`/admin/complaints/${item.id}`}
                      className="inline-flex items-center gap-1 font-label text-label-sm text-light-primary hover:underline"
                    >
                      Resolve <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-body-sm">
                      <span>Verify Severity (0–40)</span>
                      <span className="font-label tabular-nums">{draft.severity}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={draft.severity}
                      onChange={(e) => setDraftField(item, 'severity', e.target.value)}
                      className="accent-light-primary"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <div className="flex justify-between text-body-sm">
                      <span>Verify Safety Risk (0–30)</span>
                      <span className="font-label tabular-nums">{draft.safety}</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="30"
                      value={draft.safety}
                      onChange={(e) => setDraftField(item, 'safety', e.target.value)}
                      className="accent-light-secondary"
                    />
                  </label>

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {isModified && (
                      <button
                        type="button"
                        disabled={savingId === item.id}
                        onClick={() => handleSaveVerification(item)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-light-primary text-light-primary font-label text-label-sm hover:bg-light-surface-container-low disabled:opacity-60"
                      >
                        <Save className="w-3.5 h-3.5" /> Save Score
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={savingId === item.id || item.status === 'In Progress'}
                      onClick={() => handleDispatchCrew(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container disabled:opacity-60"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      {item.status === 'In Progress' ? 'Crew Dispatched' : 'Dispatch Crew'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>
    </AdminLayout>
  );
}
