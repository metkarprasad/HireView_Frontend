import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { user, token, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen dark:bg-darkBg bg-[#F8FAFC] dark:text-slate-100 text-[#0F172A] flex flex-col justify-center items-center">
        <div className="relative w-12 h-12">
          <div className="absolute top-0 left-0 w-full h-full border-4 border-[#F97316]/20 rounded-full"></div>
          <div className="absolute top-0 left-0 w-full h-full border-4 border-t-[#F97316] rounded-full animate-spin"></div>
        </div>
        <p className="mt-4 text-xs font-medium dark:text-slate-400 text-[#64748B] tracking-wide">Initializing Session...</p>
      </div>
    );
  }

  // Check both in-memory state and localStorage fallback to avoid false redirects during transitions
  const storedToken = localStorage.getItem('token');
  const storedUser = localStorage.getItem('user');
  const isAuthenticated = Boolean(user || token || (storedToken && storedUser));

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
