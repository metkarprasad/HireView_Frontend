import React, { Suspense, lazy, useState, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import StickyBreadcrumbBar from './components/StickyBreadcrumbBar';
import Navbar from './components/Navbar';
import AppSidebar from './components/AppSidebar';
import InterviewReports from './pages/InterviewReports';
import Main from './pages/Jobs/Main';
import AIInterview from './pages/AIInterview';
import OneononeInterview from './pages/OneononeInterview';
import ResumeBasedInterview from './pages/Jobs/ResumeBasedInteview';
import Schedule from './pages/Schedule';

// Lazy load all pages for code-splitting and load isolation
const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Dashboard = lazy(() => import('./pages/AIInterview'));
const Interview = lazy(() => import('./pages/Interview'));
const HistoryDetail = lazy(() => import('./pages/HistoryDetail'));
const Profile = lazy(() => import('./pages/Profile'));
const LiveInterview = lazy(() => import('./pages/LiveInterview'));
const MeetingAccess = lazy(() => import('./pages/MeetingAccess'));
const InterviewHistory = lazy(() => import('./pages/OneOnOne/InterviewHistory'));
const InterviewRecordings = lazy(() => import('./pages/OneOnOne/InterviewRecordings'));
const LiveInterviewReport = lazy(() => import('./pages/OneOnOne/LiveInterviewReport'));
const InterviewManagement = lazy(() => import('./pages/OneOnOne/InterviewManagement'));
const InterviewDetails = lazy(() => import('./pages/OneOnOne/InterviewDetails'));

function App() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const closeMobileSidebar = useCallback(() => setMobileSidebarOpen(false), []);

  return (
    <Router>
      <ScrollToTop />
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <div className="min-h-screen flex flex-col transition-colors duration-200 bg-[#F8FAFC] dark:bg-darkBg text-[#0F172A] dark:text-slate-100">
              <Navbar onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />
              <div className="flex-1 flex min-w-0">
                <AppSidebar mobileOpen={mobileSidebarOpen} onCloseMobile={closeMobileSidebar} />
                <div className="flex-1 flex flex-col min-w-0">
                  <StickyBreadcrumbBar />
                  <main className="flex-1 min-w-0">
                    <Suspense fallback={
                      <div className="min-h-[calc(100vh-3.5rem)] bg-[#F8FAFC] dark:bg-darkBg flex flex-col justify-center items-center">
                        <div className="relative w-10 h-10">
                          <div className="absolute top-0 left-0 w-full h-full border-[3px] border-orange-500/20 rounded-full"></div>
                          <div className="absolute top-0 left-0 w-full h-full border-[3px] border-t-[#F97316] rounded-full animate-spin"></div>
                        </div>
                      </div>
                    }>
                  <Routes>
                    {/* Public Routes */}
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route path="/verify-email" element={<VerifyEmail />} />
                    <Route path="/verify-otp" element={<VerifyEmail />} />
                    <Route path="/forgot-password" element={<ForgotPassword />} />
                    <Route path="/reset-password/:token" element={<ResetPassword />} />
                    <Route path="/meeting/:meetingId" element={<MeetingAccess />} />

                    {/* Protected Routes */}
                    {/* Live Interview Route */}
                    <Route path="/live-interview/:id" element={<ProtectedRoute><LiveInterview /></ProtectedRoute>} />
                    <Route
                      path="/"
                      element={
                        <ProtectedRoute>
                          {/* <Dashboard /> */}
                          <Main/>
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/ai-interview"
                    element={
                      <ProtectedRoute>
<AIInterview/>
                      </ProtectedRoute>
                    }/>

                    <Route path="/resume-based-interview" element={<ProtectedRoute> <ResumeBasedInterview/></ProtectedRoute>}/>
                    <Route
                      path="/interview/:id"
                      element={
                        <ProtectedRoute>
                          <Interview />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/live-interview" element={<ProtectedRoute><OneononeInterview/></ProtectedRoute>}/>
                    <Route
                      path="/history/:id"
                      element={
                        <ProtectedRoute>
                          <HistoryDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route path="/reports" element={<ProtectedRoute><InterviewReports defaultType="ai" /></ProtectedRoute>} />
                    <Route path="/analytics" element={<ProtectedRoute><InterviewReports defaultType="ai" /></ProtectedRoute>} />
                    <Route path="/management/history" element={<ProtectedRoute><InterviewHistory /></ProtectedRoute>} />
                    <Route path="/management/recordings" element={<ProtectedRoute><InterviewRecordings /></ProtectedRoute>} />
                    <Route path="/management/reports" element={<ProtectedRoute><InterviewReports defaultType="ai" /></ProtectedRoute>} />
                    <Route path="/live-interview/schedule" element={<ProtectedRoute><Schedule/></ProtectedRoute>}/>
                    <Route path="/live-interview/management" element={<ProtectedRoute><InterviewManagement /></ProtectedRoute>} />
                    <Route path="/live-interview/details/:id" element={<ProtectedRoute><InterviewDetails /></ProtectedRoute>} />
                    <Route path="/live-interview/history" element={<ProtectedRoute><InterviewHistory /></ProtectedRoute>} />
                    <Route path="/live-interview/recordings" element={<ProtectedRoute><InterviewRecordings /></ProtectedRoute>} />
                    <Route path="/live-interview/analytics" element={<ProtectedRoute><InterviewReports defaultType="live" /></ProtectedRoute>} />
                    <Route path="/live-interview/report/:id" element={<ProtectedRoute><LiveInterviewReport /></ProtectedRoute>} />
                  </Routes>
                    </Suspense>
                  </main>
                </div>
              </div>
            </div>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </Router>
  );
}

export default App;
