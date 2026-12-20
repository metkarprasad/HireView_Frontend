import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Brain,
  FileText,
  Video,
  History,
  Film,
  BarChart3,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  LogOut,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { shouldShowWorkspaceSidebar } from '../utils/sidebarConfig';

const SIDEBAR_STORAGE_KEY = 'hv_sidebar_collapsed';

const NAV_GROUPS = [
  {
    label: 'Interviews',
    items: [
      { label: 'Dashboard', to: '/', icon: LayoutDashboard, exact: true },
      { label: 'AI Interview', to: '/ai-interview', icon: Brain },
      { label: 'Resume Interview', to: '/resume-based-interview', icon: FileText },
      { label: 'One-on-One', to: '/live-interview', icon: Video, exact: true },
    ],
  },
  {
    label: 'Management & Insights',
    items: [
      { label: 'Interview History', to: '/live-interview/history', icon: History },
      { label: 'Interview Recordings', to: '/live-interview/recordings', icon: Film },
      { label: 'Interview Reports', to: '/reports', icon: BarChart3 },
    ],
  },
  {
    label: 'Account',
    items: [{ label: 'Profile & Settings', to: '/profile', icon: User }],
  },
];

const AppSidebar = ({ mobileOpen = false, onCloseMobile = () => {} }) => {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed));
    } catch {
      // ignore storage errors
    }
    setTooltip(null);
  }, [collapsed]);

  useEffect(() => {
    onCloseMobile();
  }, [pathname, onCloseMobile]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  if (!shouldShowWorkspaceSidebar(pathname, user)) return null;

  const checkActive = (item) => {
    if (item.exact) return pathname === item.to;
    if (item.to === '/live-interview') return pathname === '/live-interview';
    if (item.to === '/reports') {
      return (
        pathname === '/reports' ||
        pathname === '/analytics' ||
        pathname === '/live-interview/analytics' ||
        pathname.startsWith('/management/reports') ||
        Boolean(pathname.match(/^\/history\/[^/]+/)) ||
        Boolean(pathname.match(/^\/live-interview\/report\/[^/]+/))
      );
    }
    if (item.to === '/live-interview/history') {
      return (
        pathname === '/live-interview/history' ||
        pathname === '/management/history'
      );
    }
    if (item.to === '/live-interview/recordings') {
      return (
        pathname === '/live-interview/recordings' ||
        pathname === '/management/recordings'
      );
    }
    return pathname === item.to || pathname.startsWith(`${item.to}/`);
  };

  const showFloatingTooltip = (e, label) => {
    if (!collapsed) return;
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideFloatingTooltip = () => setTooltip(null);

  const handleMobileLogout = () => {
    onCloseMobile();
    logout();
    navigate('/login');
  };

  const userInitial = user.username ? user.username.charAt(0).toUpperCase() : 'U';

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={`hidden lg:flex lg:flex-col shrink-0 border-r border-[#E2E8F0] dark:border-darkBorder bg-white dark:bg-darkCard transition-[width] duration-200 ease-in-out print:hidden ${
          collapsed ? 'lg:w-[68px]' : 'lg:w-60'
        }`}
      >
        <div className="sticky top-14 h-[calc(100vh-3.5rem)] overflow-y-auto overflow-x-hidden px-2.5 py-3.5 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            {/* Collapse / Expand Header Control */}
            <div
              className={`flex items-center ${
                collapsed ? 'justify-center' : 'justify-between px-1.5'
              }`}
            >
              {!collapsed && (
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  Navigation
                </span>
              )}
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                onMouseEnter={(e) =>
                  showFloatingTooltip(e, collapsed ? 'Expand sidebar' : 'Collapse sidebar')
                }
                onMouseLeave={hideFloatingTooltip}
                onFocus={(e) =>
                  showFloatingTooltip(e, collapsed ? 'Expand sidebar' : 'Collapse sidebar')
                }
                onBlur={hideFloatingTooltip}
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                aria-expanded={!collapsed}
                className="p-1.5 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:border-[#F97316]/50 transition-colors cursor-pointer"
              >
                {collapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>
            </div>

            {/* Navigation Groups */}
            <div className="space-y-5">
              {NAV_GROUPS.map((group, groupIdx) => (
                <div key={group.label} className="space-y-1">
                  {!collapsed ? (
                    <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                      {group.label}
                    </p>
                  ) : (
                    groupIdx > 0 && (
                      <div className="mx-2 my-1.5 border-t border-[#E2E8F0] dark:border-darkBorder" />
                    )
                  )}

                  <nav className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = checkActive(item);
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          aria-label={item.label}
                          onMouseEnter={(e) => showFloatingTooltip(e, item.label)}
                          onMouseLeave={hideFloatingTooltip}
                          onFocus={(e) => showFloatingTooltip(e, item.label)}
                          onBlur={hideFloatingTooltip}
                          className={`flex items-center rounded-lg text-[13px] font-medium transition-colors ${
                            collapsed ? 'justify-center px-0 py-2.5' : 'gap-2.5 px-2.5 py-2'
                          } ${
                            active
                              ? 'bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/20'
                              : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 border border-transparent'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active
                                ? 'text-[#F97316] dark:text-orange-400'
                                : 'text-[#64748B] dark:text-slate-400'
                            }`}
                          />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </Link>
                      );
                    })}
                  </nav>
                </div>
              ))}
            </div>
          </div>

          {/* Account Footer */}
          {collapsed ? (
            <Link
              to="/profile"
              aria-label={user.username || 'Account'}
              onMouseEnter={(e) =>
                showFloatingTooltip(e, user.username || user.email || 'Account')
              }
              onMouseLeave={hideFloatingTooltip}
              className="mx-auto w-9 h-9 rounded-lg bg-orange-50 dark:bg-orange-500/15 text-[#F97316] dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/25 flex items-center justify-center text-xs font-semibold hover:bg-orange-100 dark:hover:bg-orange-500/20 transition-colors"
            >
              {userInitial}
            </Link>
          ) : (
            <div className="px-3 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/60 flex items-center gap-2.5">
              <span className="w-7 h-7 rounded-md bg-orange-50 dark:bg-orange-500/15 text-[#F97316] dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/25 flex items-center justify-center text-xs font-semibold shrink-0">
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#0F172A] dark:text-white truncate">
                  {user.username || 'Candidate'}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                  {user.email || 'Active Workspace'}
                </p>
              </div>
            </div>
          )}
        </div>
      </aside>

      {/* Floating Tooltip for Collapsed Desktop Icons */}
      {collapsed && tooltip && (
        <div
          role="tooltip"
          style={{ top: `${tooltip.top}px`, left: `${tooltip.left}px` }}
          className="hidden lg:block fixed z-[70] -translate-y-1/2 px-2.5 py-1 rounded-md bg-[#0F172A] dark:bg-slate-800 text-white text-xs font-medium shadow-md border border-slate-700/60 pointer-events-none whitespace-nowrap"
        >
          {tooltip.label}
        </div>
      )}

      {/* Mobile & Tablet Slide-Over Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-[60] transition-opacity duration-200 print:hidden ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          onClick={onCloseMobile}
          className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px]"
        />

        <aside
          aria-label="Mobile workspace sidebar"
          className={`relative h-full w-68 max-w-[82vw] bg-white dark:bg-darkCard border-r border-[#E2E8F0] dark:border-darkBorder shadow-xl flex flex-col justify-between transition-transform duration-200 ease-out ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="overflow-y-auto px-3 py-4 space-y-5">
            <div className="flex items-center justify-between px-2 pb-3 border-b border-[#E2E8F0] dark:border-darkBorder">
              <Link
                to="/"
                onClick={onCloseMobile}
                className="flex items-center gap-2.5"
              >
                <span className="w-7 h-7 rounded-lg bg-[#F97316] text-white flex items-center justify-center text-xs font-bold">
                  HV
                </span>
                <span className="font-semibold text-[15px] text-[#0F172A] dark:text-white">
                  HireView
                </span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation drawer"
                className="p-1.5 rounded-lg text-[#64748B] dark:text-slate-400 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-slate-400">
                  {group.label}
                </p>
                <nav className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = checkActive(item);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        onClick={onCloseMobile}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
                          active
                            ? 'bg-orange-50 dark:bg-orange-500/10 text-[#F97316] dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/20'
                            : 'text-[#64748B] dark:text-slate-400 hover:text-[#0F172A] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/50 border border-transparent'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            active
                              ? 'text-[#F97316] dark:text-orange-400'
                              : 'text-[#64748B] dark:text-slate-400'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>

          <div className="p-3 border-t border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkBg/60 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-7 h-7 rounded-md bg-orange-50 dark:bg-orange-500/15 text-[#F97316] dark:text-orange-400 border border-orange-200/80 dark:border-orange-500/25 flex items-center justify-center text-xs font-semibold shrink-0">
                {userInitial}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#0F172A] dark:text-white truncate">
                  {user.username || 'Candidate'}
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-slate-400 truncate">
                  {user.email || 'Active Workspace'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleMobileLogout}
              aria-label="Sign out"
              title="Sign out"
              className="p-2 rounded-lg text-[#DC2626] hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>
      </div>
    </>
  );
};

export default AppSidebar;
