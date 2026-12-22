import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { DataProvider } from './context/DataContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './components/layout/PublicLayout';
import { StudentLayout } from './components/layout/StudentLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { HomePage } from './pages/public/HomePage';
import { CoursesPage } from './pages/public/CoursesPage';
import { CourseDetailPage } from './pages/public/CourseDetailPage';
import { ForgotPasswordPage, LoginPage, SignupPage } from './pages/public/AuthPages';
import { StudentDashboard } from './pages/student/StudentDashboard';
import {
  StudentBatchDetailPage,
  StudentBatchesPage,
  StudentChapterDetailPage,
  StudentSubjectDetailPage,
} from './pages/student/StudentBatchesPage';
import { StudentExploreBatchesPage } from './pages/student/StudentExploreBatchesPage';
import { ClassroomPage } from './pages/student/ClassroomPage';
import { StudentLiveClassesPage } from './pages/student/StudentLiveClassesPage';
import {
  PracticeAttemptPage,
  StudentDppsPage,
  StudentPracticeHub,
  StudentPyqsPage,
} from './pages/student/StudentPracticePages';
import { StudentMaterialsPage } from './pages/student/StudentMaterialsPage';
import {
  StudentAnalyticsPage,
  StudentAnnouncementsPage,
  StudentProfilePage,
} from './pages/student/StudentExtrasPages';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminLiveClassesPage } from './pages/admin/AdminLiveClassesPage';
import {
  AdminChaptersPage,
  AdminFacultyPage,
  AdminStudentsPage,
  AdminSubjectsPage,
} from './pages/admin/AdminStructurePages';
import {
  AdminBatchChapterPage,
  AdminBatchDetailPage,
  AdminBatchSubjectPage,
  AdminBatchesHubPage,
} from './pages/admin/AdminBatchWorkspacePages';
import { AdminPracticeSetsPage, AdminQuestionsPage } from './pages/admin/AdminAssessmentPages';
import {
  AdminAnalyticsPage,
  AdminAnnouncementsPage,
  AdminMaterialsPage,
  AdminSettingsPage,
} from './pages/admin/AdminContentPages';
import type { UserRole } from './types/lms';

const ProtectedRoute: React.FC<{ allowedRoles: UserRole[]; children: React.ReactNode }> = ({
  allowedRoles,
  children,
}) => {
  const { user, isAuthenticated, getHomeRouteForRole } = useAuth();
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace />;
  }
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={getHomeRouteForRole(user.role)} replace />;
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => (
  <Routes>
    {/* Public Site */}
    <Route element={<PublicLayout />}>
      <Route path="/" element={<HomePage />} />
      <Route path="/courses" element={<CoursesPage />} />
      <Route path="/courses/:batchId" element={<CourseDetailPage />} />
    </Route>

    {/* Auth */}
    <Route path="/login" element={<LoginPage />} />
    <Route path="/signup" element={<SignupPage />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />

    {/* Shared Classroom Preview Route for Student, Faculty & Admin */}
    <Route
      path="/student/classes/:classId"
      element={
        <ProtectedRoute allowedRoles={['student', 'faculty', 'super_admin']}>
          <StudentLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<ClassroomPage />} />
    </Route>

    {/* Student Portal */}
    <Route
      path="/student"
      element={
        <ProtectedRoute allowedRoles={['student', 'super_admin']}>
          <StudentLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<StudentDashboard />} />
      <Route path="explore-batches" element={<StudentExploreBatchesPage />} />
      <Route path="batches" element={<StudentBatchesPage />} />
      <Route path="batches/:batchId" element={<StudentBatchDetailPage />} />
      <Route path="batches/:batchId/subjects/:subjectId" element={<StudentSubjectDetailPage />} />
      <Route path="batches/:batchId/subjects/:subjectId/chapters/:chapterId" element={<StudentChapterDetailPage />} />
      <Route path="live" element={<StudentLiveClassesPage />} />
      <Route path="dpps" element={<StudentDppsPage />} />
      <Route path="pyqs" element={<StudentPyqsPage />} />
      <Route path="practice" element={<StudentPracticeHub />} />
      <Route path="practice/:setId" element={<PracticeAttemptPage />} />
      <Route path="materials" element={<StudentMaterialsPage />} />
      <Route path="analytics" element={<StudentAnalyticsPage />} />
      <Route path="announcements" element={<StudentAnnouncementsPage />} />
      <Route path="profile" element={<StudentProfilePage />} />
    </Route>

    {/* Super Admin & Faculty Workspace */}
    <Route
      path="/admin"
      element={
        <ProtectedRoute allowedRoles={['super_admin', 'faculty']}>
          <AdminLayout />
        </ProtectedRoute>
      }
    >
      <Route index element={<AdminOverview />} />
      <Route path="analytics" element={<AdminAnalyticsPage />} />
      <Route
        path="batches"
        element={
          <ProtectedRoute allowedRoles={['super_admin', 'faculty']}>
            <AdminBatchesHubPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="batches/:batchId"
        element={
          <ProtectedRoute allowedRoles={['super_admin', 'faculty']}>
            <AdminBatchDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="batches/:batchId/subjects/:subjectId"
        element={
          <ProtectedRoute allowedRoles={['super_admin', 'faculty']}>
            <AdminBatchSubjectPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="batches/:batchId/subjects/:subjectId/chapters/:chapterId"
        element={
          <ProtectedRoute allowedRoles={['super_admin', 'faculty']}>
            <AdminBatchChapterPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="students"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminStudentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="faculty"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminFacultyPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="subjects"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminSubjectsPage />
          </ProtectedRoute>
        }
      />
      <Route path="chapters" element={<AdminChaptersPage />} />
      <Route path="live-classes" element={<AdminLiveClassesPage />} />
      <Route path="recorded-classes" element={<AdminLiveClassesPage recordedOnly />} />
      <Route path="materials" element={<AdminMaterialsPage />} />
      <Route path="questions" element={<AdminQuestionsPage />} />
      <Route path="pyqs" element={<AdminQuestionsPage pyqOnly />} />
      <Route path="dpps" element={<AdminPracticeSetsPage category="dpp" />} />
      <Route path="tests" element={<AdminPracticeSetsPage category="mock_test" />} />
      <Route path="announcements" element={<AdminAnnouncementsPage />} />
      <Route
        path="settings"
        element={
          <ProtectedRoute allowedRoles={['super_admin']}>
            <AdminSettingsPage />
          </ProtectedRoute>
        }
      />
    </Route>

    {/* Fallback */}
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes>
);

export function App() {
  return (
    <ToastProvider>
      <DataProvider>
        <AuthProvider>
          <BrowserRouter basename={import.meta.env.BASE_URL}>
            <AppRoutes />
          </BrowserRouter>
        </AuthProvider>
      </DataProvider>
    </ToastProvider>
  );
}

export default App;
