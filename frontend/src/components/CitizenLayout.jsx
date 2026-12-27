import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Landmark, Bell, PlusCircle, Menu, X, LogOut, User, FileText, Map, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../hooks/useComplaints';
import ConfigNotice from './ConfigNotice';
import { formatDateTime } from '../lib/constants';

export default function CitizenLayout({ children }) {
  const { user, profile, isAdmin, signOut } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const initials = (profile?.full_name || user?.email || 'CP')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const navClass = ({ isActive }) =>
    `px-3 py-1.5 rounded font-label text-label-lg transition-colors duration-state-change ${
      isActive
        ? 'bg-light-surface-container-low text-light-primary'
        : 'text-light-on-surface-variant hover:text-light-primary'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ConfigNotice />
      <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-7xl mx-auto px-gutter-md lg:px-gutter-lg h-16 flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-lg">
            <Link to="/" className="flex items-center gap-2.5 shrink-0">
              <span className="w-9 h-9 rounded bg-light-primary text-light-on-primary inline-flex items-center justify-center">
                <Landmark className="w-5 h-5" aria-hidden="true" />
              </span>
              <div>
                <span className="font-title text-title-md text-light-primary block leading-none">CivicPulse</span>
                <span className="hidden sm:block font-label text-label-sm text-light-secondary">Amravati Citizen Portal</span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-gutter-sm" aria-label="Citizen Portal">
              <NavLink to="/citizen" end className={navClass}>
                Dashboard
              </NavLink>
              <NavLink to="/report" className={navClass}>
                Report Issue
              </NavLink>
              <NavLink to="/explore" className={navClass}>
                Explore Map
              </NavLink>
              <NavLink to="/my-complaints" className={navClass}>
                My Complaints
              </NavLink>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="px-3 py-1.5 rounded font-label text-label-lg text-light-secondary hover:text-light-primary"
                >
                  Admin Portal
                </Link>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-gutter-sm">
            <Link
              to="/report"
              className="hidden sm:inline-flex items-center justify-center gap-1.5 px-gutter-md py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
            >
              <PlusCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-label text-label-md">Report Issue</span>
            </Link>

            {user ? (
              <>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setNotifOpen((o) => !o)}
                    aria-label="Notifications"
                    className="relative inline-flex items-center justify-center w-10 h-10 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant hover:bg-light-surface-container-low"
                  >
                    <Bell className="w-5 h-5" aria-hidden="true" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-light-error text-light-on-error text-label-sm font-label flex items-center justify-center tabular-nums">
                        {unreadCount > 9 ? '9+' : unreadCount}
                      </span>
                    )}
                  </button>

                  {notifOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-light-surface-container-lowest border border-light-outline-variant rounded-md shadow-lg p-gutter-md z-40">
                      <div className="flex items-center justify-between pb-2 border-b border-light-outline-variant">
                        <span className="font-label text-label-lg text-light-on-surface">Notifications</span>
                        <div className="flex items-center gap-3">
                          {unreadCount > 0 && (
                            <button
                              type="button"
                              onClick={markAllAsRead}
                              className="text-label-sm font-label text-light-secondary hover:underline"
                            >
                              Mark all read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setNotifOpen(false)}
                            className="text-label-sm font-label text-light-primary"
                          >
                            Close
                          </button>
                        </div>
                      </div>
                      <ul className="divide-y divide-light-outline-variant mt-2 max-h-72 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <li className="py-4 text-center font-body text-body-sm text-light-on-surface-variant">
                            No notifications yet.
                          </li>
                        ) : (
                          notifications.slice(0, 6).map((n) => (
                            <li
                              key={n.id}
                              onClick={() => {
                                markAsRead(n.id);
                                if (n.complaint_id) {
                                  setNotifOpen(false);
                                  navigate(`/complaints/${n.complaint_id}`);
                                }
                              }}
                              className={`py-2.5 cursor-pointer hover:bg-light-surface-container-low px-1 rounded ${
                                !n.is_read ? 'bg-light-surface-container-low/60' : ''
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <p className="font-label text-label-md text-light-on-surface">{n.title}</p>
                                {!n.is_read && <span className="w-2 h-2 rounded-full bg-light-secondary shrink-0" />}
                              </div>
                              <p className="font-body text-body-sm text-light-on-surface-variant mt-0.5">{n.message}</p>
                              <p className="font-body text-xs text-light-outline mt-0.5">{formatDateTime(n.created_at)}</p>
                            </li>
                          ))
                        )}
                      </ul>
                      <div className="pt-2 border-t border-light-outline-variant mt-2 text-center">
                        <Link
                          to="/profile"
                          onClick={() => setNotifOpen(false)}
                          className="font-label text-label-sm text-light-primary hover:underline"
                        >
                          View all notifications &amp; profile
                        </Link>
                      </div>
                    </div>
                  )}
                </div>

                <Link
                  to="/profile"
                  className="hidden sm:flex items-center gap-2 pl-2 border-l border-light-outline-variant hover:opacity-80"
                  title="Profile & Notifications"
                >
                  <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary font-label text-label-md flex items-center justify-center">
                    {initials}
                  </span>
                  <span className="font-label text-label-md text-light-on-surface max-w-[140px] truncate">
                    {profile?.full_name || 'Citizen'}
                  </span>
                </Link>

                <button
                  type="button"
                  onClick={handleSignOut}
                  title="Sign out"
                  aria-label="Sign out"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-gutter-md py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low font-label text-label-md"
              >
                Citizen Login
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="md:hidden p-2 rounded border border-light-outline-variant text-light-on-surface-variant"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-gutter-md py-3 flex flex-col gap-1">
            <Link to="/citizen" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-light-surface-container-low font-label text-label-md">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </Link>
            <Link to="/report" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-light-surface-container-low font-label text-label-md">
              <PlusCircle className="w-4 h-4" /> Report Issue
            </Link>
            <Link to="/explore" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-light-surface-container-low font-label text-label-md">
              <Map className="w-4 h-4" /> Explore Map
            </Link>
            <Link to="/my-complaints" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-light-surface-container-low font-label text-label-md">
              <FileText className="w-4 h-4" /> My Complaints
            </Link>
            <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2 px-3 py-2 rounded hover:bg-light-surface-container-low font-label text-label-md">
              <User className="w-4 h-4" /> Profile &amp; Notifications
            </Link>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-2 px-3 py-2 rounded text-light-error hover:bg-light-error-container/40 font-label text-label-md text-left"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            )}
          </div>
        )}
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-md lg:px-gutter-lg py-gutter-xl">
        {children}
      </main>
    </div>
  );
}
