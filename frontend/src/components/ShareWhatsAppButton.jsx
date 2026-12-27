import { useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';

export function buildWhatsAppShareUrl(complaint) {
  const url = `${window.location.origin}/complaints/${complaint.id}`;
  const text = [
    `*CivicPulse Amravati — Neighbor Upvote Request*`,
    `Ref: *${complaint.reference_id}* (${complaint.priority_tier} • ${complaint.priority_score}/100)`,
    `Issue: ${complaint.title}`,
    `Area: ${complaint.address} (${complaint.ward})`,
    ``,
    `Please upvote this issue so Amravati Municipal crews fix it faster:`,
    url,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export default function ShareWhatsAppButton({ complaint, compact = false }) {
  const [copied, setCopied] = useState(false);
  if (!complaint) return null;

  const waUrl = buildWhatsAppShareUrl(complaint);

  const handleCopy = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const url = `${window.location.origin}/complaints/${complaint.id}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  if (compact) {
    return (
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        title="Share on WhatsApp for neighbor upvotes"
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16A34A] text-white font-label text-label-sm hover:opacity-90"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>WhatsApp</span>
      </a>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 px-gutter-md py-2.5 rounded bg-[#16A34A] text-white font-label text-label-md hover:opacity-90 transition-opacity"
      >
        <Share2 className="w-4 h-4" />
        <span>Share on WhatsApp</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        title="Copy complaint link"
        className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low"
      >
        {copied ? <Check className="w-4 h-4 text-light-priority-low" /> : <Copy className="w-4 h-4" />}
        <span>{copied ? 'Copied' : 'Copy Link'}</span>
      </button>
    </div>
  );
}
