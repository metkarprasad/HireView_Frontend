import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { shouldShowWorkspaceSidebar } from '../utils/sidebarConfig';
import {
  Sun,
  Moon,
  LogOut,
  User,
  LayoutDashboard,
  Menu,
  X,
  Brain,
  FileText,
  Video,
  BarChart3,
} from 'lucide-react';

const Navbar = ({ onOpenMobileSidebar }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasWorkspaceSidebar = shouldShowWorkspaceSidebar(location.pathname, user);
  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem('darkMode');
    return saved ? JSON.parse(saved) : false;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('darkMode', JSON.stringify(darkMode));
  }, [darkMode]);

  const handleLogout = () => {
    setMobileMenuOpen(false);
    logout();
    navigate('/login');
  };

  const isActive = (path) =>
    path === '/'
      ? location.pathname === '/'
      : path === '/reports'
      ? location.pathname === '/reports' ||
        location.pathname === '/analytics' ||
        location.pathname === '/live-interview/analytics'
      : location.pathname === path || location.pathname.startsWith(`${path}/`);

  const desktopLinks = [
    { label: 'Dashboard', to: '/', icon: LayoutDashboard },
    { label: 'AI Interview', to: '/ai-interview', icon: Brain },
    { label: 'Resume Interview', to: '/resume-based-interview', icon: FileText },
    { label: 'One-on-One', to: '/live-interview', icon: Video },
    { label: 'Reports', to: '/reports', icon: BarChart3 },
  ];

  return (
    <nav className="sticky top-0 z-50 h-14 border-b border-[#E2E8F0] dark:border-darkBorder bg-white/95 dark:bg-darkCard/95 text-[#0F172A] dark:text-slate-100 backdrop-blur-md transition-colors print:hidden">
      <div className="max-w-[1600px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
        {/* Brand Wordmark & Mobile Sidebar Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          {user && hasWorkspaceSidebar && onOpenMobileSidebar && (
            <button
              type="button"
              onClick={onOpenMobileSidebar}
              className="lg:hidden p-1.5 rounded-lg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Open navigation sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
          )}
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-7 h-7 rounded-lg bg-[#F97316] text-white flex items-center justify-center text-xs font-bold tracking-tight shadow-xs group-hover:bg-[#EA580C] transition-colors">
              HV
            </span>
            <span className="font-semibold text-[15px] tracking-tight text-[#0F172A] dark:text-white">
              HireView
            </span>
          </Link>
        </div>

        {/* Tablet/Desktop Top Nav (compact, complements sidebar on lg+) */}
        {user && (
          <div className="hidden md:flex lg:hidden items-center gap-1 overflow-x-auto">
            {desktopLinks.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setDarkMode(!darkMode)}
            className="p-2 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white transition-colors cursor-pointer"
            aria-label="Toggle Theme"
            title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4 text-[#F97316]" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2 pl-2 border-l border-[#E2E8F0] dark:border-darkBorder">
              <Link
                to="/profile"
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 transition-colors"
              >
                <span className="w-6 h-6 rounded-md bg-orange-50 dark:bg-orange-500/15 text-[#F97316] dark:text-orange-400 border border-orange-200 dark:border-orange-500/25 flex items-center justify-center text-[11px] font-semibold">
                  {user.username ? user.username.charAt(0).toUpperCase() : 'U'}
                </span>
                <span className="text-xs font-medium text-[#0F172A] dark:text-slate-200 max-w-[120px] truncate">
                  {user.username}
                </span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Sign out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium text-[#64748B] dark:text-slate-300 hover:text-[#0F172A] dark:hover:text-white transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] transition-colors"
              >
                Get Started
              </Link>
            </div>
          )}

          {user && !hasWorkspaceSidebar && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-lg border border-[#E2E8F0] dark:border-darkBorder text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>

      {/* Fallback Mobile Menu (when workspace sidebar is hidden, e.g. interview rooms) */}
      {user && !hasWorkspaceSidebar && mobileMenuOpen && (
        <div className="md:hidden border-b border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard px-4 py-3 space-y-1 shadow-md">
          {[
            ...desktopLinks,
            { label: 'Profile & Settings', to: '/profile', icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}

          <div className="pt-2 mt-2 border-t border-[#E2E8F0] dark:border-darkBorder flex items-center justify-between px-3 py-1">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                {user.username}
              </p>
              <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                {user.email}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
