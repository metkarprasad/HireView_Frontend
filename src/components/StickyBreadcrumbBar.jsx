import React from 'react';
import { Link, useLocation, useNavigate, matchPath } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Resolves consistent breadcrumb trail and back-navigation metadata for the current route.
 * Top-level pages return showBack: false so duplicate/unnecessary back buttons are never rendered.
 * Returns null on public auth routes, landing dashboard, and active full-screen interview rooms.
 */
const resolveRouteMeta = (pathname, search, state) => {
  // Exact routes with no sub-navigation bar
  if (
    pathname === '/' ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/verify-email' ||
    pathname === '/verify-otp' ||
    pathname === '/forgot-password'
  ) {
    return null;
  }

  // Dynamic routes that should stay unobstructed (auth resets, active meeting/interview rooms)
  if (
    matchPath('/reset-password/:token', pathname) ||
    matchPath('/meeting/:meetingId', pathname) ||
    matchPath('/interview/:id', pathname)
  ) {
    return null;
  }

  // Top-level module destinations (no Back button)
  if (pathname === '/live-interview') {
    return {
      showBack: false,
      items: [
        { label: 'Dashboard', to: '/' },
        { label: 'One-on-One Interview' },
      ],
    };
  }

  if (pathname === '/ai-interview') {
    return {
      showBack: false,
      items: [
        { label: 'Dashboard', to: '/' },
        { label: 'AI Interview' },
      ],
    };
  }

  if (pathname === '/reports' || pathname === '/analytics' || pathname === '/management/reports') {
    return {
      showBack: false,
      items: [
        { label: 'Dashboard', to: '/' },
        { label: 'Interview Reports' },
      ],
    };
  }

  if (pathname === '/profile') {
    return {
      showBack: false,
      items: [
        { label: 'Dashboard', to: '/' },
        { label: 'Profile' },
      ],
    };
  }

  if (pathname === '/resume-based-interview') {
    return {
      showBack: false,
      items: [
        { label: 'Dashboard', to: '/' },
        { label: 'Resume-Based Interview' },
      ],
    };
  }

  // One-on-One nested pages
  if (pathname === '/live-interview/schedule') {
    const isEdit = new URLSearchParams(search).has('edit');
    return {
      showBack: true,
      fallbackBackTo: '/live-interview',
      items: [
        { label: 'One-on-One Interview', to: '/live-interview' },
        { label: isEdit ? 'Edit Interview' : 'Schedule Interview' },
      ],
    };
  }

  if (pathname === '/live-interview/management') {
    return {
      showBack: true,
      fallbackBackTo: '/live-interview',
      items: [
        { label: 'One-on-One Interview', to: '/live-interview' },
        { label: 'Interview Management' },
      ],
    };
  }

  if (pathname === '/live-interview/history' || pathname === '/management/history') {
    return {
      showBack: true,
      fallbackBackTo: '/live-interview/management',
      items: [
        { label: 'Interview Management', to: '/live-interview/management' },
        { label: 'Interview History' },
      ],
    };
  }

  if (pathname === '/live-interview/analytics') {
    return {
      showBack: true,
      fallbackBackTo: '/live-interview/management',
      items: [
        { label: 'Interview Management', to: '/live-interview/management' },
        { label: 'Interview Reports' },
      ],
    };
  }

  if (pathname === '/live-interview/recordings' || pathname === '/management/recordings') {
    return {
      showBack: true,
      fallbackBackTo: '/live-interview/management',
      items: [
        { label: 'Interview Management', to: '/live-interview/management' },
        { label: 'Interview Recordings' },
      ],
    };
  }

  if (matchPath('/live-interview/details/:id', pathname)) {
    const fromHistory = state?.from === 'history';
    return {
      showBack: true,
      fallbackBackTo: fromHistory ? '/live-interview/history' : '/live-interview',
      items: fromHistory
        ? [
            { label: 'One-on-One Interview', to: '/live-interview' },
            { label: 'Interview History', to: '/live-interview/history' },
            { label: 'Interview Details' },
          ]
        : [
            { label: 'One-on-One Interview', to: '/live-interview' },
            { label: 'Upcoming Interviews', to: '/live-interview' },
            { label: 'Interview Details' },
          ],
    };
  }

  if (matchPath('/live-interview/report/:id', pathname)) {
    return {
      showBack: true,
      fallbackBackTo: '/live-interview/history',
      items: [
        { label: 'One-on-One Interview', to: '/live-interview' },
        { label: 'Interview History', to: '/live-interview/history' },
        { label: 'Interview Report' },
      ],
    };
  }

  // Individual AI / Resume Interview Report
  if (matchPath('/history/:id', pathname)) {
    const typeQuery = state?.interviewType ? `?type=${state.interviewType}` : '';
    const backTarget =
      state?.from === 'history'
        ? `/live-interview/history${typeQuery}`
        : `/reports${typeQuery}`;
    return {
      showBack: true,
      fallbackBackTo: backTarget,
      items: [
        { label: 'Dashboard', to: '/' },
        {
          label: state?.from === 'history' ? 'Interview History' : 'Interview Reports',
          to: backTarget,
        },
        { label: 'Interview Report' },
      ],
    };
  }

  // Exclude active AI Live Interview room (/live-interview/:id)
  if (matchPath('/live-interview/:id', pathname)) {
    return null;
  }

  return null;
};

const StickyBreadcrumbBar = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const meta = resolveRouteMeta(location.pathname, location.search, location.state);
  if (!meta) return null;

  const handleBack = () => {
    const historyIdx = window.history.state?.idx;
    if (typeof historyIdx === 'number' && historyIdx > 0) {
      navigate(-1);
      return;
    }
    navigate(meta.fallbackBackTo || '/');
  };

  return (
    <div className="sticky top-14 z-40 w-full border-b border-[#E2E8F0] dark:border-darkBorder bg-white/95 dark:bg-darkBg/95 backdrop-blur-md transition-colors print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-10 py-2 flex flex-wrap items-center gap-2.5 text-xs">
        {meta.showBack && (
          <>
            <button
              type="button"
              onClick={handleBack}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E2E8F0] dark:border-darkBorder bg-[#F8FAFC] dark:bg-darkCard text-[#0F172A] dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium transition-colors cursor-pointer shrink-0"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <span
              className="h-4 w-px bg-[#E2E8F0] dark:bg-darkBorder shrink-0"
              aria-hidden="true"
            />
          </>
        )}

        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 min-w-0">
          {meta.items.map((item, idx) => {
            const isLast = idx === meta.items.length - 1;
            return (
              <React.Fragment key={`${item.label}-${idx}`}>
                {idx > 0 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                )}
                {isLast || !item.to ? (
                  <span
                    aria-current={isLast ? 'page' : undefined}
                    className={
                      isLast
                        ? 'font-semibold text-[#0F172A] dark:text-white truncate max-w-[210px] sm:max-w-md'
                        : 'font-medium text-[#64748B] dark:text-slate-400 truncate'
                    }
                  >
                    {item.label}
                  </span>
                ) : (
                  <Link
                    to={item.to}
                    className="font-medium text-[#64748B] dark:text-slate-400 hover:text-[#F97316] dark:hover:text-orange-400 transition-colors truncate"
                  >
                    {item.label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default StickyBreadcrumbBar;
