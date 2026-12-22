import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  ClipboardCheck,
  FileText,
  GraduationCap,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  ListTree,
  LogOut,
  Megaphone,
  Menu,
  PlaySquare,
  Radio,
  Settings,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { Badge, BrandLogo } from '../ui';
import { DemoBanner } from './DemoBanner';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

interface AdminNavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  end?: boolean;
  adminOnly?: boolean;
}

const adminSections: Array<{ label: string; items: AdminNavItem[] }> = [
  {
    label: 'Workspace',
    items: [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Academic Structure',
    items: [
      { to: '/admin/batches', label: 'Batches', icon: Layers, adminOnly: true },
      { to: '/admin/students', label: 'Students', icon: Users, adminOnly: true },
      { to: '/admin/faculty', label: 'Faculty', icon: GraduationCap, adminOnly: true },
      { to: '/admin/subjects', label: 'Subjects', icon: BookOpen, adminOnly: true },
      { to: '/admin/chapters', label: 'Chapters', icon: ListTree },
    ],
  },
  {
    label: 'Classes & Content',
    items: [
      { to: '/admin/live-classes', label: 'Live Classes', icon: Radio },
      { to: '/admin/recorded-classes', label: 'Recorded Classes', icon: PlaySquare },
      { to: '/admin/materials', label: 'Study Materials', icon: FileText },
    ],
  },
  {
    label: 'Assessment Engine',
    items: [
      { to: '/admin/questions', label: 'MCQ Question Bank', icon: HelpCircle },
      { to: '/admin/dpps', label: 'DPP Management', icon: ClipboardCheck },
      { to: '/admin/pyqs', label: 'PYQ Library', icon: History },
      { to: '/admin/tests', label: 'Tests & Results', icon: Trophy },
    ],
  },
  {
    label: 'Institute',
    items: [
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone },
      { to: '/admin/settings', label: 'Settings', icon: Settings, adminOnly: true },
    ],
  },
];

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { db } = useData();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isSuperAdmin = user?.role === 'super_admin';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderNav = (onSelect?: () => void) => (
    <div className="space-y-5">
      {adminSections.map((section) => {
        const items = section.items.filter((i) => !i.adminOnly || isSuperAdmin);
        if (items.length === 0) return null;
        return (
          <div key={section.label}>
            <p className="mb-1.5 px-3 text-[11px] font-semibold text-[#94A3B8]">{section.label}</p>
            <div className="space-y-0.5">
              {items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={onSelect}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#3156D9] text-white'
                          : 'text-[#CBD5E1] hover:bg-white/10 hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DemoBanner compact />
      <div className="flex flex-1">
        {/* Desktop Admin Sidebar (Solid Deep Navy) */}
        <aside className="hidden w-64 shrink-0 flex-col bg-[#172554] text-white lg:flex">
          <div className="flex h-16 items-center border-b border-white/10 px-5">
            <Link to="/admin">
              <BrandLogo
                name={db.settings.name}
                subtitle={isSuperAdmin ? 'Super Admin Panel' : 'Faculty Workspace'}
                inverted
              />
            </Link>
          </div>
          <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Admin sidebar">
            {renderNav()}
          </nav>
          <div className="border-t border-white/10 p-4">
            <Link
              to="/"
              className="mb-2 flex w-full items-center justify-center rounded-lg border border-white/15 px-3 py-2 text-xs font-semibold text-[#E2E8F0] hover:bg-white/10"
            >
              View public website
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white hover:bg-[#DC2626]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Mobile Drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div className="fixed inset-0 bg-[#0F172A]/60" onClick={() => setDrawerOpen(false)} />
            <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-[#172554] text-white shadow-xl">
              <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
                <BrandLogo name={db.settings.name} subtitle="Admin Console" inverted />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation"
                  className="rounded-lg p-1.5 text-white/80 hover:bg-white/10"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto px-3 py-4">{renderNav(() => setDrawerOpen(false))}</nav>
              <div className="border-t border-white/10 p-4">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-semibold text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* Main Panel */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 sm:px-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open admin navigation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172554] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <Badge tone={isSuperAdmin ? 'navy' : 'violet'}>
                {isSuperAdmin ? 'Super Admin' : 'Faculty'}
              </Badge>
              <span className="hidden text-xs text-[#64748B] sm:inline">
                Timezone: {db.settings.timezone}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/admin/live-classes"
                className="hidden rounded-lg bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#3156D9] hover:bg-[#E0E7FF] sm:inline-flex"
              >
                Manage live classes
              </Link>
              <div className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-2.5 py-1.5">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#172554] text-xs font-bold text-white">
                  {user?.avatarInitials ?? 'AD'}
                </span>
                <span className="hidden leading-tight sm:block">
                  <span className="block text-xs font-bold text-[#172554]">{user?.fullName}</span>
                  <span className="block text-[10px] text-[#64748B]">{user?.email}</span>
                </span>
              </div>
            </div>
          </header>

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};
