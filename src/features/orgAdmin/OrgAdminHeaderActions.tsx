import { AddUserModal, CsvImportModal } from "@features/orgAdmin/OrgAdminPanel";
import { useState } from "react";
import { useNavigate } from "react-router-dom";

const OrgAdminHeaderActions = () => {
  const navigate = useNavigate();
  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);
  const refresh = () => window.dispatchEvent(new Event("org-admin-users-changed"));

  return (
    <>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", width: "100%" }}>
        <button
          type="button"                           
          className="btn-new btn-new-bg"          
          style={{ fontSize: "0.82rem" }}
          onClick={() => setAddOpen(true)}
        >
          Add User                                
        </button>                                                   
        <button                                    
          type="button"
          className="btn-new"
          style={{ fontSize: "0.82rem", background: "#f0f9ff", color: "#0369a1", borderColor: "#bae6fd" }}
          onClick={() => setCsvOpen(true)}
        >
          Import Users
        </button>
        <button
          type="button"
          className="btn-new"
          style={{ minWidth: 34, width: 34, height: 34, padding: 0, marginLeft: 4 }}
          onClick={() => navigate("/mail/INBOX")}
          aria-label="Go to Homepage"
          data-tooltip-id="my-tooltip"
          data-tooltip-content="Go to Homepage"
          data-tooltip-place="bottom"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M3 10.5 12 3l9 7.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5.5 9.8V20h13V9.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M10 20v-6h4v6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      <AddUserModal isOpen={addOpen} onClose={() => setAddOpen(false)} onSuccess={refresh} />
      <CsvImportModal isOpen={csvOpen} onClose={() => setCsvOpen(false)} onSuccess={refresh} />
    </>
  );
};

export default OrgAdminHeaderActions;
