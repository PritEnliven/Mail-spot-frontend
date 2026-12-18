import { AdminUIProvider } from '@context/AdminUIContext';
import { ProfileProvider } from '@context/userContext';
import { AccountProvider } from '@context/AccountContext';
import { AuthProvider } from '@context/AuthContext';
import { ApiInterceptor, isJwtExpired } from '@services/apiService';
import { Suspense, useEffect } from 'react';
import { Navigate, Outlet, Route, Routes, useSearchParams } from 'react-router-dom';
import { lazyWithRetry } from '@utils/lazyWithRetry';
import AppLoader from '@components/layout/AppLoader';
import AuthLayout from '@components/layout/AuthLayout';
import ProtectedRoute from '@components/auth/ProtectedRoute';
import { userStorage } from '@utils/userStorage';

// Lazy loaded components (retry + one-shot full reload on stale Firebase chunks)
const AdminSettings = lazyWithRetry(() => import('@features/AdminSettings/AdminSettings'));
const Login = lazyWithRetry(() => import('@features/login/Login'));
const MailboxPage = lazyWithRetry(() => import('@features/emails/MailBoxPage'));
const EmailDetailPage = lazyWithRetry(() => import('@features/emails/EmailDetailPage'));
const SettingsPage = lazyWithRetry(() => import('@features/settings/SettingsPage'));
const CalendarPage = lazyWithRetry(() => import('@features/calendar/CalendarPage'));
const ContactsPage = lazyWithRetry(() => import('@features/contacts/ContactsPage'));
const RegisterPage = lazyWithRetry(() => import('@features/register/RegisterPage'));
const ForgotPage = lazyWithRetry(() => import('@features/forgot/ForgotPage'));
const AppLayout = lazyWithRetry(() => import('@components/layout/AppLayout'));
const AdminLogin = lazyWithRetry(() => import('@features/adminLogin/adminLogin'));
const AdminLayout = lazyWithRetry(() => import('@components/layout/adminLayout/AdminLayout'));
const AdminDashboard = lazyWithRetry(() => import('@features/AdminDashboard/AdminDashboard'));
const AdminOutsideMail = lazyWithRetry(() => import('@features/AdminOutsideMail/AdminOutsideMail'));
const AdminRules = lazyWithRetry(() => import('@features/AdminRules/AdminRules'));
const AdminForwardApprovals = lazyWithRetry(() => import('@features/AdminForwardApprovals/AdminForwardApprovals'));
const RuleViolationsPage = lazyWithRetry(() => import('@features/AdminRules/RuleViolationsPage'));
const RegisterOrgPage = lazyWithRetry(() => import('@features/registerOrg/RegisterOrgPage'));
const OrgAdminShell = lazyWithRetry(() => import('@features/orgAdmin/OrgAdminShell'));

/**
 * WsTokenHandler — detects the ?wstoken= query param that the workspace
 * switcher (or post-org-onboarding redirect) adds when navigating to a
 * different subdomain. Stores the token / org meta and cleans the URL.
 */
const WsTokenHandler = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  useEffect(() => {
    const wstoken = searchParams.get('wstoken');
    if (!wstoken) return;

    userStorage.setItem('token', wstoken);

    const orgSlug = searchParams.get('orgSlug');
    const orgName = searchParams.get('orgName');
    if (orgSlug) userStorage.setItem('ms_org_slug', orgSlug);
    if (orgName) userStorage.setItem('ms_org_name', orgName);
    userStorage.removeItem('ms_onboarding_required');

    const next = new URLSearchParams(searchParams.toString());
    next.delete('wstoken');
    next.delete('orgSlug');
    next.delete('orgName');
    setSearchParams(next, { replace: true });
  }, []);

  return null;
};

// Admin protected route component
const AdminProtectedRoute = () => {
  const token = localStorage.getItem('adminToken');
  if (!token || isJwtExpired(token)) {
    if (token) {
      ApiInterceptor.clearAdminData();
    }
    return <Navigate to="/admin/login" replace />;
  }
  return <Outlet />;
};

const AppRoutes = () => {
  return (
    <AuthProvider>
    <Suspense fallback={<AppLoader />}>
      {/* Handle ?wstoken= from workspace switcher in production */}
      <WsTokenHandler />
      <Routes>

        {/* public auth routes — shared left panel stays mounted across login/register/forgot */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register-org" element={<RegisterOrgPage />} />
          <Route path="/forgot" element={<ForgotPage />} />
        </Route>

        {/* Admin routes */}
        <Route path="/admin/login" element={<AdminLogin />} />

        <Route element={
          <AdminUIProvider>
            <AdminProtectedRoute />
          </AdminUIProvider>
        }>
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="outside-mail" element={<AdminOutsideMail key="outside" />} />
            <Route path="out-of-hours-mail" element={<AdminOutsideMail key="outOfHours" variant="outOfHours" />} />
            <Route path="ai-rule-mail" element={<RuleViolationsPage />} />
            <Route path="rules" element={<AdminRules />} />
            <Route path="rule-forwarding" element={<AdminForwardApprovals />} />
            <Route path="settings" element={<AdminSettings />} />
          </Route>
        </Route>

        <Route path="/" element={<Navigate to="/admin/login" replace />} />

        {/* User protected routes */}
        <Route path="/" element={
          <ProtectedRoute>
            <AccountProvider>
              <ProfileProvider>
                {/* No full-window spinner for the mail app: it shows its own skeletons once mounted */}
                <Suspense fallback={null}>
                  <AppLayout />
                </Suspense>
              </ProfileProvider>
            </AccountProvider>
          </ProtectedRoute>
        }>
          {/* Default redirect */}
          <Route index element={<Navigate to="/mail/INBOX" replace />} />

          {/* Mailbox routes */}
          <Route path="mail/:boxName" element={<MailboxPage />}>
            <Route path=":emailId" element={<EmailDetailPage />} />
          </Route>

          {/* Settings route */}
          <Route path="mail/settings" element={<SettingsPage />} />
          <Route path="mail/calendar" element={<CalendarPage />} />
          <Route path="mail/contact" element={<ContactsPage />} />

          {/* Optional: calendar can reuse MailboxPage */}
          <Route path="calendar/:boxName" element={<MailboxPage />} />
        </Route>

        {/* Workspace admin — same tools as the platform admin panel, scoped to this org */}
        <Route
          path="/org-admin"
          element={
            <ProtectedRoute>
              <OrgAdminShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="outside-mail" element={<AdminOutsideMail key="outside" />} />
          <Route path="out-of-hours-mail" element={<AdminOutsideMail key="outOfHours" variant="outOfHours" />} />
          <Route path="ai-rule-mail" element={<RuleViolationsPage />} />
          <Route path="rules" element={<AdminRules />} />
          <Route path="rule-forwarding" element={<AdminForwardApprovals />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </Suspense>
    </AuthProvider>
  );
};

export default AppRoutes;
