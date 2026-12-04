import { useNavigate } from "react-router-dom";

const OrgAdminHeaderActions = () => {
  const navigate = useNavigate();

  return (
    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", width: "100%" }}>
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
  );
};

export default OrgAdminHeaderActions;
