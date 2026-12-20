import { matchPath } from 'react-router-dom';

const HIDDEN_EXACT = new Set([
  '/login',
  '/signup',
  '/verify-email',
  '/verify-otp',
  '/forgot-password',
]);

export const shouldShowWorkspaceSidebar = (pathname, user) => {
  if (!user) return false;

  if (
    HIDDEN_EXACT.has(pathname) ||
    matchPath('/reset-password/:token', pathname) ||
    matchPath('/meeting/:meetingId', pathname) ||
    matchPath('/interview/:id', pathname) ||
    matchPath('/live-interview/:id', pathname)
  ) {
    return (
      pathname === '/live-interview/schedule' ||
      pathname === '/live-interview/management' ||
      pathname === '/live-interview/history' ||
      pathname === '/live-interview/recordings' ||
      pathname === '/live-interview/analytics' ||
      pathname === '/reports' ||
      pathname === '/management/history' ||
      pathname === '/management/recordings' ||
      pathname === '/management/reports' ||
      Boolean(matchPath('/live-interview/details/:id', pathname)) ||
      Boolean(matchPath('/live-interview/report/:id', pathname))
    );
  }

  return true;
};
