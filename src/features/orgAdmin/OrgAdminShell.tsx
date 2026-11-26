import AdminLayout from "@components/layout/adminLayout/AdminLayout";
import { AdminUIProvider } from "@context/AdminUIContext";
import { useAuth } from "@context/AuthContext";
import { Navigate } from "react-router-dom";

/**
 * Workspace admin shell. Reuses the platform admin layout and pages.
 * AdminProvider switches API calls to /org/admin/panel so lists stay
 * inside this organization.
 */
const OrgAdminShell = () => {
  const { isOrgAdmin } = useAuth();
  if (!isOrgAdmin) {
    return <Navigate to="/mail/INBOX" replace />;
  }
  return (
    <AdminUIProvider>
      <AdminLayout variant="org" />
    </AdminUIProvider>
  );
};

export default OrgAdminShell;
