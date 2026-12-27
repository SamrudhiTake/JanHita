import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { User, Bell, CheckCheck, Save, Shield } from 'lucide-react';
import CitizenLayout from '../components/CitizenLayout';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../hooks/useComplaints';
import { useToast } from '../contexts/ToastContext';
import { NAGPUR_WARDS, formatDateTime } from '../lib/constants';

export default function ProfileNotificationsPage() {
  const { user, profile, updateProfile } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [ward, setWard] = useState(profile?.ward || NAGPUR_WARDS[2]);
  const [phone, setPhone] = useState(profile?.phone || '');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name || '');
      setWard(profile.ward || NAGPUR_WARDS[2]);
      setPhone(profile.phone || '');
    }
  }, [profile]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!user?.id) return;
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        ward,
        phone: phone.trim() || null,
      });
      addToast('Profile details updated.', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <CitizenLayout>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
        {/* Profile Form */}
        <section className="lg:col-span-5 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md self-start">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
              <User className="w-4 h-4" />
            </span>
            <div>
              <h1 className="font-headline text-headline-sm text-light-on-surface">Citizen Profile</h1>
              <p className="font-body text-body-sm text-light-on-surface-variant">{user?.email}</p>
            </div>
          </div>

          <div className="p-2.5 rounded bg-light-surface border border-light-outline-variant flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 font-label text-label-sm text-light-on-surface-variant">
              <Shield className="w-4 h-4 text-light-secondary" /> Account Role
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm uppercase">
              {profile?.role || 'citizen'}
            </span>
          </div>

          <form onSubmit={handleSaveProfile} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Full Name</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="rounded border-light-outline-variant text-body-md"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Primary Amravati Ward</span>
              <select
                value={ward}
                onChange={(e) => setWard(e.target.value)}
                className="rounded border-light-outline-variant text-body-md"
              >
                {NAGPUR_WARDS.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-light-on-surface">Phone Number</span>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98XXXXXXXX"
                className="rounded border-light-outline-variant text-body-md"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-md hover:bg-light-primary-container disabled:opacity-60"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </section>

        {/* Notifications Center */}
        <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-md p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-light-outline-variant">
            <div className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-light-primary" />
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Notifications ({unreadCount} unread)
              </h2>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex items-center gap-1 font-label text-label-md text-light-secondary hover:underline"
              >
                <CheckCheck className="w-4 h-4" /> Mark all as read
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <div className="py-10 text-center font-body text-body-md text-light-on-surface-variant">
              You have no notifications yet. Status updates on your complaints will appear here in real time.
            </div>
          ) : (
            <ul className="divide-y divide-light-outline-variant">
              {notifications.map((n) => (
                <li
                  key={n.id}
                  className={`py-3 px-2 rounded flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                    !n.is_read ? 'bg-light-surface-container-low/70' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      {!n.is_read && <span className="w-2 h-2 rounded-full bg-light-secondary" />}
                      <p className="font-label text-label-md text-light-on-surface">{n.title}</p>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{n.message}</p>
                    <p className="font-body text-xs text-light-outline mt-1">{formatDateTime(n.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!n.is_read && (
                      <button
                        type="button"
                        onClick={() => markAsRead(n.id)}
                        className="px-2.5 py-1 rounded border border-light-outline-variant font-label text-label-sm text-light-on-surface-variant hover:bg-light-surface-container-low"
                      >
                        Mark read
                      </button>
                    )}
                    {n.complaint_id && (
                      <Link
                        to={`/complaints/${n.complaint_id}`}
                        onClick={() => markAsRead(n.id)}
                        className="px-2.5 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:bg-light-primary-container"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </CitizenLayout>
  );
}
