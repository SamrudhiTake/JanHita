import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Landmark,
  LayoutDashboard,
  Flame,
  ListChecks,
  Map,
  Building2,
  BarChart3,
  ExternalLink,
  PanelLeft,
  Zap,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useComplaints } from '../hooks/useComplaints';
import ConfigNotice from './ConfigNotice';

export default function AdminLayout({ title = 'Municipal Overview', children }) {
  const { profile, signOut } = useAuth();
  const { complaints } = useComplaints();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const criticalCount = complaints.filter(
    (c) => c.priority_tier === 'Critical' && c.status !== 'Resolved' && c.status !== 'Rejected'
  ).length;

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded font-label text-label-md transition-colors duration-state-change ${
      isActive
        ? 'bg-light-primary-container text-light-on-primary'
        : 'text-light-inverse-on-surface hover:bg-light-primary-container'
    }`;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const SidebarContent = ({ onNavigate }) => (
    <>
      <div>
        <div className="h-16 px-gutter-md flex items-center justify-between gap-2.5 border-b border-light-primary-container">
          <Link to="/admin" onClick={onNavigate} className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-light-secondary text-light-on-secondary inline-flex items-center justify-center">
              <Landmark className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <span className="font-title text-title-md block leading-none">CivicPulse</span>
              <span className="font-label text-label-sm text-light-inverse-primary">AMC Admin</span>
            </div>
          </Link>
          {mobileOpen && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden p-1 rounded text-light-inverse-on-surface hover:bg-light-primary-container"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <nav className="p-gutter-sm flex flex-col gap-1" aria-label="Admin Navigation">
          <NavLink to="/admin" end onClick={onNavigate} className={navLinkClass}>
            <LayoutDashboard className="w-4 h-4" aria-hidden="true" />
            <span>Overview</span>
          </NavLink>
          <NavLink
            to="/admin/priority-queue"
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center justify-between px-3 py-2.5 rounded font-label text-label-md transition-colors duration-state-change ${
                isActive
                  ? 'bg-light-primary-container text-light-on-primary'
                  : 'text-light-inverse-on-surface hover:bg-light-primary-container'
              }`
            }
          >
            <span className="flex items-center gap-2.5">
              <Flame className="w-4 h-4" aria-hidden="true" />
              <span>Priority Queue</span>
            </span>
            <span className="px-1.5 py-0.5 rounded-full bg-light-error text-light-on-error text-label-sm tabular-nums">
              {criticalCount}
            </span>
          </NavLink>
          <NavLink to="/admin/complaints" onClick={onNavigate} className={navLinkClass}>
            <ListChecks className="w-4 h-4" aria-hidden="true" />
            <span>All Complaints</span>
          </NavLink>
          <NavLink to="/admin/map" onClick={onNavigate} className={navLinkClass}>
            <Map className="w-4 h-4" aria-hidden="true" />
            <span>Complaint Map</span>
          </NavLink>
          <NavLink to="/admin/departments" onClick={onNavigate} className={navLinkClass}>
            <Building2 className="w-4 h-4" aria-hidden="true" />
            <span>Departments</span>
          </NavLink>
          <NavLink to="/admin/analytics" onClick={onNavigate} className={navLinkClass}>
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            <span>Analytics</span>
          </NavLink>
          <Link
            to="/"
            onClick={onNavigate}
            className="flex items-center gap-2.5 px-3 py-2.5 rounded text-light-inverse-on-surface hover:bg-light-primary-container font-label text-label-md"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>Citizen Portal</span>
          </Link>
        </nav>
      </div>

      <div className="p-gutter-md border-t border-light-primary-container flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="font-label text-label-md truncate">{profile?.full_name || 'NMC Administrator'}</p>
          <p className="font-body text-body-sm text-light-inverse-primary truncate">
            {profile?.departments?.name || 'Municipal Commissionerate'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          title="Sign out"
          aria-label="Sign out"
          className="p-2 rounded text-light-inverse-on-surface hover:bg-light-primary-container shrink-0"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex flex-col bg-light-surface text-light-on-surface">
      <ConfigNotice />
      <div className="flex-1 flex min-w-0">
        {/* Desktop Sidebar */}
        {sidebarOpen && (
          <aside className="hidden lg:flex w-60 shrink-0 bg-light-primary text-light-on-primary flex-col justify-between sticky top-0 h-screen">
            <SidebarContent />
          </aside>
        )}

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="w-64 bg-light-primary text-light-on-primary flex flex-col justify-between h-full shadow-xl">
              <SidebarContent onNavigate={() => setMobileOpen(false)} />
            </div>
            <div className="flex-1 bg-light-scrim/50" onClick={() => setMobileOpen(false)} />
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="min-h-[64px] bg-light-surface-container-lowest border-b border-light-outline-variant px-gutter-md lg:px-gutter-lg py-2 flex flex-wrap items-center justify-between gap-gutter-sm sticky top-0 z-20">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((o) => !o)}
                aria-label="Toggle sidebar"
                className="hidden lg:inline-flex p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 rounded border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container-low shrink-0"
              >
                <PanelLeft className="w-4 h-4" />
              </button>
              <h1 className="font-headline text-title-md sm:text-headline-sm text-light-on-surface truncate">
                {title}
              </h1>
            </div>
            <div className="flex items-center gap-gutter-sm shrink-0">
              <Link
                to="/admin/priority-queue"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-gutter-md sm:py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm sm:text-label-md hover:bg-light-primary-container"
              >
                <Zap className="w-4 h-4 shrink-0" /> Priority Queue
              </Link>
            </div>
          </header>

          <main className="flex-1 p-gutter-md lg:p-gutter-lg flex flex-col gap-gutter-lg">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
