import { useMemo, useState } from 'react';
import { Building2, Plus, Mail, Clock, CheckCircle2, AlertCircle } from 'lucide-react';
import AdminLayout from '../../components/AdminLayout';
import { useComplaints, useDepartments } from '../../hooks/useComplaints';
import { useToast } from '../../contexts/ToastContext';
import { COMPLAINT_CATEGORIES } from '../../lib/constants';
import { apiFetch } from '../../lib/api';

export default function AdminDepartmentsPage() {
  const { departments, loading, refetch } = useDepartments();
  const { complaints } = useComplaints();
  const { addToast } = useToast();

  const [showForm, setShowForm] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [categoryMapping, setCategoryMapping] = useState('Potholes');
  const [headName, setHeadName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [slaHours, setSlaHours] = useState(48);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const deptStats = useMemo(() => {
    const map = {};
    for (const d of departments) {
      const assigned = complaints.filter((c) => c.department_id === d.id);
      const active = assigned.filter((c) => c.status !== 'Resolved' && c.status !== 'Rejected').length;
      const resolved = assigned.filter((c) => c.status === 'Resolved').length;
      const avgScore =
        assigned.length > 0
          ? Math.round(assigned.reduce((s, c) => s + c.priority_score, 0) / assigned.length)
          : 0;
      map[d.id] = { total: assigned.length, active, resolved, avgScore };
    }
    return map;
  }, [departments, complaints]);

  const handleCreateDept = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiFetch('/api/departments', {
        method: 'POST',
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          categoryMapping,
          headName: headName.trim(),
          contactEmail: contactEmail.trim(),
          slaHours: Number(slaHours),
          description: description.trim() || null,
        }),
      });
      addToast(`Department "${name}" created.`, 'success');
      setCode('');
      setName('');
      setHeadName('');
      setContactEmail('');
      setDescription('');
      setShowForm(false);
      refetch();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdminLayout title="Department Management">
      <div className="flex flex-wrap items-center justify-between gap-gutter-md">
        <p className="font-body text-body-md text-light-on-surface-variant">
          Nagpur Municipal Corporation departments, SLA targets, and real-time complaint workload.
        </p>
        <button
          type="button"
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container"
        >
          <Plus className="w-4 h-4" /> {showForm ? 'Close Form' : 'Add Department'}
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreateDept}
          className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Department Code *</span>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. NMC-PARK"
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Department Name *</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Parks & Horticulture"
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Primary Category *</span>
            <select
              value={categoryMapping}
              onChange={(e) => setCategoryMapping(e.target.value)}
              className="rounded border-light-outline-variant text-body-md"
            >
              {COMPLAINT_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Department Head *</span>
            <input
              type="text"
              required
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
              placeholder="e.g. Er. Sneha Deshmukh"
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">Contact Email *</span>
            <input
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="dept@nagpurcivic.gov.in"
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm">SLA Target (Hours) *</span>
            <input
              type="number"
              required
              min={1}
              value={slaHours}
              onChange={(e) => setSlaHours(e.target.value)}
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <label className="sm:col-span-2 lg:col-span-3 flex flex-col gap-1">
            <span className="font-label text-label-sm">Scope / Description</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Responsibilities and field teams..."
              className="rounded border-light-outline-variant text-body-md"
            />
          </label>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-gutter-lg py-2 rounded bg-light-secondary text-light-on-secondary font-label text-label-md hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Create Department'}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-12 text-center font-body text-body-md text-light-on-surface-variant">
          Loading departments...
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {departments.map((d) => {
            const st = deptStats[d.id] || { total: 0, active: 0, resolved: 0, avgScore: 0 };
            return (
              <article
                key={d.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono text-xs px-2 py-0.5 rounded bg-light-surface-container-low text-light-primary">
                      {d.code}
                    </span>
                    <span className="inline-flex items-center gap-1 font-label text-label-sm text-light-secondary">
                      <Clock className="w-3.5 h-3.5" /> SLA {d.sla_hours}h
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Building2 className="w-5 h-5 text-light-primary shrink-0" />
                    <h2 className="font-title text-title-md text-light-on-surface">{d.name}</h2>
                  </div>
                  <p className="font-body text-body-sm text-light-on-surface-variant mt-1">
                    {d.description || `Handles ${d.category_mapping} complaints.`}
                  </p>
                  <div className="mt-3 text-body-sm text-light-on-surface-variant flex flex-col gap-1">
                    <span>Head: <strong className="text-light-on-surface">{d.head_name}</strong></span>
                    <span className="inline-flex items-center gap-1">
                      <Mail className="w-3.5 h-3.5" /> {d.contact_email}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-light-outline-variant text-center">
                  <div className="p-2 rounded bg-light-surface">
                    <p className="font-headline text-headline-sm text-light-priority-high tabular-nums flex items-center justify-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" /> {st.active}
                    </p>
                    <p className="font-label text-xs text-light-on-surface-variant">Active</p>
                  </div>
                  <div className="p-2 rounded bg-light-surface">
                    <p className="font-headline text-headline-sm text-light-priority-low tabular-nums flex items-center justify-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {st.resolved}
                    </p>
                    <p className="font-label text-xs text-light-on-surface-variant">Resolved</p>
                  </div>
                  <div className="p-2 rounded bg-light-surface">
                    <p className="font-headline text-headline-sm text-light-primary tabular-nums">{st.avgScore}</p>
                    <p className="font-label text-xs text-light-on-surface-variant">Avg Score</p>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </AdminLayout>
  );
}
