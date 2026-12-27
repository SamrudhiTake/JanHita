import { useEffect, useState } from 'react';
import { Share2, Copy, Check } from 'lucide-react';
import { API_URL } from '../lib/api';

let cachedServerPublicUrl = null;

function isLocalhost(origin) {
  return /localhost|127\.0\.0\.1/.test(origin);
}

export function getShareOrigin(serverPublicUrl) {
  const configured = (import.meta.env.VITE_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  if (currentOrigin && !isLocalhost(currentOrigin)) {
    return currentOrigin;
  }

  if (serverPublicUrl) return serverPublicUrl.replace(/\/+$/, '');
  if (API_URL && !isLocalhost(API_URL)) return API_URL;
  return currentOrigin;
}

export function buildComplaintLink(complaint, serverPublicUrl) {
  const origin = getShareOrigin(serverPublicUrl);
  return `${origin}/complaints/${complaint.id}`;
}

export function buildWhatsAppShareUrl(complaint, serverPublicUrl) {
  const url = buildComplaintLink(complaint, serverPublicUrl);
  const text = [
    `*CivicPulse Amravati — Neighbor Upvote Request*`,
    `Ref: *${complaint.reference_id}* (${complaint.priority_tier} • ${complaint.priority_score}/100)`,
    `Issue: ${complaint.title}`,
    `Area: ${complaint.address} (${complaint.ward})`,
    ``,
    `Open & upvote this issue so Amravati Municipal crews fix it faster:`,
    url,
  ].join('\n');
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export default function ShareWhatsAppButton({ complaint, compact = false }) {
  const [copied, setCopied] = useState(false);
  const [serverPublicUrl, setServerPublicUrl] = useState(cachedServerPublicUrl);

  useEffect(() => {
    if (cachedServerPublicUrl || !isLocalhost(window.location.origin)) return;
    fetch(`${API_URL}/api/health`)
      .then((r) => r.json())
      .then((d) => {
        if (d?.publicUrl) {
          cachedServerPublicUrl = d.publicUrl;
          setServerPublicUrl(d.publicUrl);
        }
      })
      .catch(() => {});
  }, []);

  if (!complaint) return null;

  const complaintUrl = buildComplaintLink(complaint, serverPublicUrl);
  const waUrl = buildWhatsAppShareUrl(complaint, serverPublicUrl);

  const handleCopy = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(complaintUrl);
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
        title={`Share link on WhatsApp: ${complaintUrl}`}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#16A34A] text-white font-label text-label-sm hover:opacity-90"
      >
        <Share2 className="w-3.5 h-3.5" />
        <span>WhatsApp</span>
      </a>
    );
  }

  return (
    <div className="inline-flex flex-wrap items-center gap-2">
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        title={`Share link on WhatsApp: ${complaintUrl}`}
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
