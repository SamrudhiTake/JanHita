import {
  Construction,
  Trash2,
  LightbulbOff,
  Droplets,
  Waves,
  ShieldAlert,
  AlertOctagon,
} from 'lucide-react';
import { getTierMeta, getStatusMeta, COMPLAINT_CATEGORIES } from '../lib/constants';

export function PriorityBadge({ score, tier, showScore = true }) {
  const meta = getTierMeta(tier ?? score);
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-label text-label-sm tabular-nums ${meta.badgeClass}`}
    >
      {meta.label === 'Critical' && <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />}
      <span>
        {meta.label}
        {showScore && typeof score === 'number' ? ` • ${score}` : ''}
      </span>
    </span>
  );
}

export function StatusBadge({ status }) {
  const cls = getStatusMeta(status);
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full font-label text-label-sm ${cls}`}>
      {status}
    </span>
  );
}

export function CategoryIcon({ category, className = 'w-5 h-5' }) {
  switch (category) {
    case 'Potholes':
      return <Construction className={className} aria-hidden="true" />;
    case 'Garbage overflow':
      return <Trash2 className={className} aria-hidden="true" />;
    case 'Broken streetlights':
      return <LightbulbOff className={className} aria-hidden="true" />;
    case 'Water leakage':
      return <Droplets className={className} aria-hidden="true" />;
    case 'Drainage problems':
      return <Waves className={className} aria-hidden="true" />;
    default:
      return <ShieldAlert className={className} aria-hidden="true" />;
  }
}

export function CategoryBadge({ category }) {
  const cat = COMPLAINT_CATEGORIES.find((c) => c.value === category);
  return (
    <span className="inline-flex items-center gap-1.5 text-body-sm font-label text-light-on-surface-variant">
      <CategoryIcon category={category} className="w-3.5 h-3.5 text-light-primary" />
      <span>{cat ? cat.label : category}</span>
    </span>
  );
}
