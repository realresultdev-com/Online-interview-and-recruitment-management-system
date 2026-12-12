import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import ProtectedRoute from './components/common/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import VerifyEmailPage from './pages/VerifyEmailPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import JobsListPage from './pages/JobsListPage';
import JobDetailPage from './pages/JobDetailPage';

import CandidateDashboard from './pages/CandidateDashboard';
import CandidateProfilePage from './pages/CandidateProfilePage';
import ApplicationTrackerPage from './pages/ApplicationTrackerPage';
import TakeTestPage from './pages/TakeTestPage';
import MockInterviewPage from './pages/MockInterviewPage';
import AiInterviewSessionPage from './pages/AiInterviewSessionPage';

import RecruiterDashboard from './pages/RecruiterDashboard';
import CompanyProfilePage from './pages/CompanyProfilePage';
import JobFormPage from './pages/JobFormPage';
import ApplicantKanbanPage from './pages/ApplicantKanbanPage';
import QuestionBankPage from './pages/QuestionBankPage';
import TestBuilderPage from './pages/TestBuilderPage';

import InterviewerDashboard from './pages/InterviewerDashboard';
import InterviewSchedulerPage from './pages/InterviewSchedulerPage';
import InterviewRoomPage from './pages/InterviewRoomPage';
import FeedbackFormPage from './pages/FeedbackFormPage';
import OfferPage from './pages/OfferPage';

import AdminDashboard from './pages/AdminDashboard';
import ReportsPage from './pages/ReportsPage';
import ProfileSettingsPage from './pages/ProfileSettingsPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Toaster position="top-right" />
            <Routes>
              {/* Public Routes */}
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/jobs" element={<JobsListPage />} />
              <Route path="/jobs/:id" element={<JobDetailPage />} />

              {/* Candidate Routes */}
              <Route
                path="/candidate/dashboard"
                element={
                  <ProtectedRoute roles={['candidate']}>
                    <CandidateDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/profile"
                element={
                  <ProtectedRoute roles={['candidate']}>
                    <CandidateProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/applications"
                element={
                  <ProtectedRoute roles={['candidate']}>
                    <ApplicationTrackerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/tests/:testId/attempt/:applicationId"
                element={
                  <ProtectedRoute roles={['candidate']}>
                    <TakeTestPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/candidate/mock-interview"
                element={
                  <ProtectedRoute roles={['candidate']}>
                    <MockInterviewPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/ai-interview/:id"
                element={
                  <ProtectedRoute>
                    <AiInterviewSessionPage />
                  </ProtectedRoute>
                }
              />

              {/* Recruiter Routes */}
              <Route
                path="/recruiter/dashboard"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin']}>
                    <RecruiterDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/company"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin']}>
                    <CompanyProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/jobs/new"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin']}>
                    <JobFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/jobs/:id/edit"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin']}>
                    <JobFormPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/jobs/:jobId/kanban"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin', 'interviewer']}>
                    <ApplicantKanbanPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/questions"
                element={
                  <ProtectedRoute roles={['recruiter', 'interviewer', 'admin']}>
                    <QuestionBankPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/recruiter/tests"
                element={
                  <ProtectedRoute roles={['recruiter', 'admin']}>
                    <TestBuilderPage />
                  </ProtectedRoute>
                }
              />

              {/* Interviewer & Shared Interview Routes */}
              <Route
                path="/interviewer/dashboard"
                element={
                  <ProtectedRoute roles={['interviewer', 'admin']}>
                    <InterviewerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviews/schedule"
                element={
                  <ProtectedRoute>
                    <InterviewSchedulerPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviews/room/:token"
                element={
                  <ProtectedRoute>
                    <InterviewRoomPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/interviews/:id/feedback"
                element={
                  <ProtectedRoute roles={['interviewer', 'recruiter', 'admin']}>
                    <FeedbackFormPage />
                  </ProtectedRoute>
                }
              />

              {/* Offers */}
              <Route
                path="/offers"
                element={
                  <ProtectedRoute>
                    <OfferPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/offers/:id"
                element={
                  <ProtectedRoute>
                    <OfferPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin & Reports */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute roles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/reports"
                element={
                  <ProtectedRoute roles={['admin', 'recruiter']}>
                    <ReportsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/settings/profile"
                element={
                  <ProtectedRoute>
                    <ProfileSettingsPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
