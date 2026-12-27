import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { API_URL } from '../lib/api';

export default function ConfigNotice() {
  const [status, setStatus] = useState({ offline: false, dbDisconnected: false });

  useEffect(() => {
    let active = true;
    const check = () => {
      fetch(`${API_URL}/api/health`)
        .then((r) => r.json().then((d) => ({ ok: r.ok, data: d })))
        .then(({ ok, data }) => {
          if (!active) return;
          setStatus({
            offline: !ok,
            dbDisconnected: ok && data.dbConnected === false,
          });
        })
        .catch(() => {
          if (active) setStatus({ offline: true, dbDisconnected: false });
        });
    };
    check();
    const timer = setInterval(check, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  if (!status.offline && !status.dbDisconnected) return null;

  return (
    <div className="bg-light-priority-medium-container border-b border-light-priority-medium px-gutter-md py-2.5">
      <div className="max-w-7xl mx-auto flex items-center gap-2 text-light-on-priority-medium-container">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        {status.offline ? (
          <p className="font-body text-body-sm">
            <span className="font-label">Backend API unreachable:</span> Start the backend in{' '}
            <code className="font-mono bg-white/60 px-1 rounded">backend/</code> with{' '}
            <code className="font-mono bg-white/60 px-1 rounded">npm run dev</code> ({API_URL}).
          </p>
        ) : (
          <p className="font-body text-body-sm">
            <span className="font-label">Waiting for MongoDB Atlas:</span> Add{' '}
            <code className="font-mono bg-white/60 px-1 rounded">0.0.0.0/0</code> in{' '}
            <strong>MongoDB Atlas → Security → Network Access</strong>. Backend will auto-connect in seconds.
          </p>
        )}
      </div>
    </div>
  );
}
