import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { LogIn, Menu, ShieldCheck, X } from 'lucide-react';
import { BrandLogo, Button } from '../ui';
import { DemoBanner } from './DemoBanner';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/courses', label: 'Batches & Courses' },
];

export const PublicLayout: React.FC = () => {
  const { user, getHomeRouteForRole } = useAuth();
  const { db } = useData();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC]">
      <DemoBanner />
      <header className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="shrink-0">
            <BrandLogo name={db.settings.name} subtitle={db.settings.agencyAttribution} />
          </Link>

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'bg-[#EEF2FF] text-[#3156D9]'
                      : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <a
              href="/#live-platform"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
            >
              Live Classes
            </a>
            <a
              href="/#faculty"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
            >
              Faculty
            </a>
            <a
              href="/#faq"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
            >
              FAQ
            </a>
            <a
              href="/#inquiry"
              className="rounded-lg px-3.5 py-2 text-sm font-semibold text-[#475569] hover:bg-[#F1F5F9] hover:text-[#172554]"
            >
              Contact
            </a>
          </nav>

          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <Link to={getHomeRouteForRole(user.role)}>
                <Button size="sm" variant="primary">
                  Open {user.role === 'student' ? 'Student Portal' : 'Admin Console'}
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button size="sm" variant="outline">
                    <LogIn className="h-4 w-4" />
                    Sign in
                  </Button>
                </Link>
                <Link to="/login?role=super_admin">
                  <Button size="sm" variant="navy">
                    <ShieldCheck className="h-4 w-4" />
                    Admin Demo
                  </Button>
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#172554] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E2E8F0] bg-white px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              <Link to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#172554] hover:bg-[#F1F5F9]">
                Home
              </Link>
              <Link to="/courses" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#172554] hover:bg-[#F1F5F9]">
                Batches & Courses
              </Link>
              <a href="/#live-platform" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#172554] hover:bg-[#F1F5F9]">
                Live Classes
              </a>
              <a href="/#inquiry" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#172554] hover:bg-[#F1F5F9]">
                Contact & Inquiry
              </a>
              <div className="mt-2 flex flex-col gap-2 border-t border-[#E2E8F0] pt-3">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" className="w-full">
                    Open Demo Login
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#1E3A8A] bg-[#172554] text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo name={db.settings.name} subtitle={db.settings.agencyAttribution} inverted />
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#CBD5E1]">
                {db.settings.tagline} All sample faculty profiles, testimonials, scores, and batch records are demonstration data built by iWAAT for institute evaluation.
              </p>
              <p className="mt-3 text-xs text-[#93C5FD]">
                {db.settings.address} · {db.settings.supportPhone}
              </p>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Platform</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                <li><Link to="/courses" className="hover:text-white">Explore batches</Link></li>
                <li><Link to="/login?role=student" className="hover:text-white">Student portal demo</Link></li>
                <li><Link to="/login?role=super_admin" className="hover:text-white">Super Admin console</Link></li>
                <li><Link to="/login?role=faculty" className="hover:text-white">Faculty workspace</Link></li>
              </ul>
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Transparency</h3>
              <ul className="mt-3 space-y-2 text-sm text-[#CBD5E1]">
                <li>Timezone: {db.settings.timezone}</li>
                <li>Video hosting: Official YouTube embeds</li>
                <li>Backend adapter: Supabase-ready + Demo Mode</li>
                <li>Email: {db.settings.supportEmail}</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/15 pt-6 text-xs text-[#94A3B8] sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} {db.settings.name}. Interactive LMS Demo built by iWAAT.</p>
            <p>Sample data only — no real student records or live payment processing.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
