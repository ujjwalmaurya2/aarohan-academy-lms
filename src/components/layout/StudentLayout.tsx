import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bell,
  Compass,
  Home,
  Layers,
  LogOut,
  Menu,
  User,
  X,
} from 'lucide-react';
import { BrandLogo, Badge } from '../ui';
import { DemoBanner } from './DemoBanner';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const studentNav = [
  { to: '/student', label: 'Dashboard', icon: Home, end: true },
  { to: '/student/explore-batches', label: 'Batches', icon: Compass },
  { to: '/student/batches', label: 'My Batches', icon: Layers },
  { to: '/student/analytics', label: 'Performance', icon: BarChart3 },
  { to: '/student/announcements', label: 'Announcements', icon: Bell },
  { to: '/student/profile', label: 'Profile', icon: User },
];

const mobileBottomNav = [
  { to: '/student', label: 'Home', icon: Home, end: true },
  { to: '/student/explore-batches', label: 'Batches', icon: Compass },
  { to: '/student/batches', label: 'My Batches', icon: Layers },
  { to: '/student/analytics', label: 'Stats', icon: BarChart3 },
  { to: '/student/profile', label: 'Profile', icon: User },
];

export const StudentLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { db, getAccessibleBatchesForUser, getVisibleAnnouncements } = useData();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const batches = getAccessibleBatchesForUser(user);
  const unreadCount = user
    ? getVisibleAnnouncements(user).filter((a) => !a.readByUserIds.includes(user.id)).length
    : 0;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DemoBanner compact />
      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E2E8F0] bg-white lg:flex">
          <div className="flex h-16 items-center border-b border-[#E2E8F0] px-5">
            <Link to="/student">
              <BrandLogo name={db.settings.name} subtitle="Student Portal" />
            </Link>
          </div>
          <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Student sidebar">
            {studentNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-[#EEF2FF] text-[#3156D9]'
                        : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]'
                    }`
                  }
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4.5 w-4.5 shrink-0" />
                    {item.label}
                  </span>
                  {item.to === '/student/announcements' && unreadCount > 0 && (
                    <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                      {unreadCount}
                    </span>
                  )}
                </NavLink>
              );
            })}
          </nav>
          <div className="border-t border-[#E2E8F0] p-4">
            <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-[11px] font-semibold text-[#64748B]">Enrolled batches</p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {batches.map((b) => (
                  <Badge key={b.id} tone="blue">
                    {b.code}
                  </Badge>
                ))}
                {batches.length === 0 && (
                  <span className="text-xs text-[#64748B]">No active batch</span>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#475569] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-[#0F172A]/60" onClick={() => setSidebarOpen(false)} />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-[#E2E8F0] px-4">
                <BrandLogo name={db.settings.name} subtitle="Student Portal" />
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-[#475569] hover:bg-[#F1F5F9]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto p-3">
                {studentNav.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.end}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold ${
                          isActive
                            ? 'bg-[#EEF2FF] text-[#3156D9]'
                            : 'text-[#475569] hover:bg-[#F1F5F9]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="h-4.5 w-4.5" />
                        {item.label}
                      </span>
                      {item.to === '/student/announcements' && unreadCount > 0 && (
                        <span className="rounded bg-[#DC2626] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {unreadCount}
                        </span>
                      )}
                    </NavLink>
                  );
                })}
              </nav>
              <div className="border-t border-[#E2E8F0] p-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs font-semibold text-[#475569]"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172554] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="hidden items-center gap-2 sm:flex">
                <span className="text-xs font-medium text-[#64748B]">Active batch scope:</span>
                {batches.map((b) => (
                  <Badge key={b.id} tone="blue">
                    {b.name}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Link
                to="/student/announcements"
                aria-label="Announcements"
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
              >
                <Bell className="h-4.5 w-4.5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#DC2626] px-1 text-[10px] font-bold text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </Link>
              <Link
                to="/student/profile"
                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5 hover:bg-[#F1F5F9]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#3156D9] text-xs font-bold text-white">
                  {user?.avatarInitials ?? 'ST'}
                </span>
                <span className="hidden text-left leading-tight sm:block">
                  <span className="block text-xs font-bold text-[#172554]">{user?.fullName}</span>
                  <span className="block text-[10px] text-[#64748B]">{user?.enrollmentCode ?? 'Student'}</span>
                </span>
              </Link>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-24 sm:px-6 lg:pb-10">
            <Outlet />
          </main>

          {/* Mobile Bottom Navigation */}
          <nav
            aria-label="Mobile navigation"
            className="fixed right-0 bottom-0 left-0 z-30 grid grid-cols-5 border-t border-[#E2E8F0] bg-white lg:hidden"
          >
            {mobileBottomNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center gap-1 py-2 text-[10px] font-semibold ${
                      isActive ? 'text-[#3156D9]' : 'text-[#64748B]'
                    }`
                  }
                >
                  <Icon className="h-4.5 w-4.5" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
};
