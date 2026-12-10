import SubmitButton from "@components/ui/form/SubmitButton";
import { showError } from "@components/ui/toast/toastNotification";
import { useAuth } from "@context/AuthContext";
import enlivenLogo from "@images/enliven-logo.svg";
import errorIcon16 from "@images/error-icon-16.svg";
import mailIconfocuse from "@images/mail-icon-16-blue.svg";
import mailIcon from "@images/mail-icon-16.svg";
import mailSpotLogo from "@images/mailspot-login-logo.svg";
import nameIconfocuse from "@images/name-icon-16-blue.svg";
import nameIcon from "@images/name-icon-16.svg";
import passwordHideIcon from "@images/password-hide-icon-16.svg";
import lockIconfocuse from "@images/password-icon-16-blue.svg";
import lockIcon from "@images/password-icon-16.svg";
import passwordShowIcon from "@images/password-show-icon-16.svg";
import { registerOrg } from "@services/org/orgService";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { userStorage } from '@utils/userStorage';

const RegisterOrgPage = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuth();

  const [orgName, setOrgName] = useState("");
  const [orgEmail, setOrgEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [adminUsername, setAdminUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = (): boolean => {
    const e: Record<string, string> = {};
    if (!orgName.trim()) e.orgName = "Organization name is required";
    if (!orgEmail.trim()) e.orgEmail = "Admin email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orgEmail))
      e.orgEmail = "Please enter a valid email";
    if (!password) e.password = "Password is required";
    else if (password.length < 8) e.password = "Password must be at least 8 characters";
    if (password !== confirmPassword) e.confirmPassword = "Passwords do not match";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setIsSubmitting(true);
    try {
      const response = await registerOrg({
        orgName: orgName.trim(),
        orgEmail: orgEmail.trim(),
        password,
        adminUsername: adminUsername.trim() || undefined,
      });

      if (response?.statusCode === 201 || response?.success) {
        const data = response.data ?? response;
        setAuth({
          token: data.token,
          orgSlug: data.slug,
          onboardingRequired: !!data.onboardingRequired,
          orgName: data.orgName,
        });
        // Store legacy keys used elsewhere in the app
        userStorage.setItem("email", data.email);
        userStorage.setItem("username", data.username);
        userStorage.setItem("id", data.id);
        userStorage.setItem("token", data.token);

        // A new admin still needs IMAP/SMTP. An existing individual account
        // already has those credentials and the password from this form, so
        // skip the name/email/password and mailbox steps.
        if (data.onboardingRequired) {
          navigate("/register");
          return;
        }

        const orgSlug = data.slug as string | undefined;
        const orgName = data.orgName as string | undefined;
        const token = data.token as string;
        if (orgSlug) {
          const rootDomain = (
            (import.meta.env.VITE_TENANT_ROOT_DOMAIN as string | undefined) ||
            "localhost"
          ).trim();
          const { protocol, port } = window.location;
          const portPart = port ? `:${port}` : "";
          const url = new URL(
            `${protocol}//${orgSlug}.${rootDomain}${portPart}/mail/INBOX`
          );
          url.searchParams.set("wstoken", token);
          if (orgName) url.searchParams.set("orgName", orgName);
          url.searchParams.set("orgSlug", orgSlug);
          window.location.href = url.toString();
          return;
        }
        window.location.href = "/mail/INBOX";
      } else {
        const msg =
          response?.data?.error ||
          response?.data?.message ||
          response?.message ||
          "Registration failed. Please try again.";
        showError(msg);
      }
    } catch (err: any) {
      showError(err?.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const ErrorMsg = ({ field }: { field: string }) =>
    errors[field] ? (
      <span className="error-input-text">
        <img src={errorIcon16} alt="" width="16" height="16" className="me-2" />
        {errors[field]}
      </span>
    ) : null;

  return (
    <div className="col-md-6 p-0 position-relative power-add h-100vh">
      <div className="login-box-main-wrapper-register">
        <div className="d-flex align-items-center justify-content-center">
          <nav aria-label="breadcrumb" className="breadcrumb-sec">
            <ol className="breadcrumb">
              <li className="breadcrumb-item">Register</li>
              <li className="breadcrumb-item active" aria-current="page">
                Create Organization
              </li>
            </ol>
          </nav>
        </div>

        <div className="login-main-right-section">
          <div className="login-box-main">
            <div className="d-flex align-items-center justify-content-between brand-logo-login mb-3">
              <a href="#">
                <img src={mailSpotLogo} alt="MailSpot" />
              </a>
              <span
                className="badge"
                style={{
                  background: "#dbeafe",
                  color: "#1d4ed8",
                  borderRadius: 8,
                  padding: "4px 10px",
                  fontSize: "0.75rem",
                  fontWeight: 600,
                }}
              >
                Organization
              </span>
            </div>

            <form onSubmit={handleSubmit} noValidate>
              {/* Organization Name */}
              <div className="form-group">
                <label className="control-label required">Organization Name</label>
                <div className="input-group2">
                  <div className="input-control">
                    <div className="input-icon-add">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Acme Corp"
                        value={orgName}
                        onChange={(e) => {
                          setOrgName(e.target.value);
                          setErrors((prev) => ({ ...prev, orgName: "" }));
                        }}
                        onFocus={() => setFocusedField("orgName")}
                        onBlur={() => setFocusedField(null)}
                      />
                      <img
                        src={focusedField === "orgName" ? nameIconfocuse : nameIcon}
                        alt=""
                        className="input-icon-1"
                      />
                    </div>
                  </div>
                </div>
                <ErrorMsg field="orgName" />
              </div>

              {/* Admin Email */}
              <div className="form-group">
                <label className="control-label required">Admin Email</label>
                <div className="input-group2">
                  <div className="input-control">
                    <div className="input-icon-add">
                      <input
                        type="email"
                        className="form-control"
                        placeholder="admin@acme.com"
                        value={orgEmail}
                        onChange={(e) => {
                          setOrgEmail(e.target.value);
                          setErrors((prev) => ({ ...prev, orgEmail: "" }));
                        }}
                        onFocus={() => setFocusedField("orgEmail")}
                        onBlur={() => setFocusedField(null)}
                      />
                      <img
                        src={focusedField === "orgEmail" ? mailIconfocuse : mailIcon}
                        alt=""
                        className="input-icon-1"
                      />
                    </div>
                  </div>
                </div>
                <ErrorMsg field="orgEmail" />
              </div>

              {/* Admin Username (optional) */}
              <div className="form-group">
                <label className="control-label">Admin Username</label>
                <div className="input-group2">
                  <div className="input-control">
                    <div className="input-icon-add">
                      <input
                        type="text"
                        className="form-control"
                        placeholder="john"
                        value={adminUsername}
                        onChange={(e) => setAdminUsername(e.target.value)}
                        onFocus={() => setFocusedField("adminUsername")}
                        onBlur={() => setFocusedField(null)}
                      />
                      <img
                        src={focusedField === "adminUsername" ? nameIconfocuse : nameIcon}
                        alt=""
                        className="input-icon-1"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Password */}
              <div className="form-group">
                <label className="control-label required">Password</label>
                <div className="input-group2 icon-right2 password-show-hide">
                  <div className="input-control">
                    <div className="input-icon-add">
                      <input
                        type={showPassword ? "text" : "password"}
                        className="form-control"
                        placeholder="Min 8 characters"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          setErrors((prev) => ({ ...prev, password: "" }));
                        }}
                        onFocus={() => setFocusedField("password")}
                        onBlur={() => setFocusedField(null)}
                        autoComplete="new-password"
                      />
                      <img
                        src={focusedField === "password" ? lockIconfocuse : lockIcon}
                        alt=""
                        className="input-icon-1"
                      />
                      <img
                        src={showPassword ? passwordShowIcon : passwordHideIcon}
                        alt={showPassword ? "Hide" : "Show"}
                        className="input-icon-2"
                        onClick={() => setShowPassword(!showPassword)}
                        style={{ cursor: "pointer" }}
                      />
                    </div>
                  </div>
                </div>
                <ErrorMsg field="password" />
              </div>

              {/* Confirm Password */}
              <div className="form-group">
                <label className="control-label required">Confirm Password</label>
                <div className="input-group2 icon-right2 password-show-hide">
                  <div className="input-control">
                    <div className="input-icon-add">
                      <input
                        type={showConfirm ? "text" : "password"}
                        className="form-control"
                        placeholder="Repeat password"
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          setErrors((prev) => ({ ...prev, confirmPassword: "" }));
                        }}
                        onFocus={() => setFocusedField("confirmPassword")}
                        onBlur={() => setFocusedField(null)}
                        autoComplete="new-password"
                      />
                      <img
                        src={focusedField === "confirmPassword" ? lockIconfocuse : lockIcon}
                        alt=""
                        className="input-icon-1"
                      />
                      <img
                        src={showConfirm ? passwordShowIcon : passwordHideIcon}
                        alt={showConfirm ? "Hide" : "Show"}
                        className="input-icon-2"
                        onClick={() => setShowConfirm(!showConfirm)}
                        style={{ cursor: "pointer" }}
                      />
                    </div>
                  </div>
                </div>
                <ErrorMsg field="confirmPassword" />
              </div>

              <div className="login-btn">
                <SubmitButton
                  type="submit"
                  className="btn-new w-100 loading-spinner"
                  onClick={() => {}}
                  loading={isSubmitting}
                >
                  {isSubmitting ? "Creating Organization…" : "Create Organization"}
                </SubmitButton>
              </div>
            </form>

            <hr />
            <div className="d-flex align-items-center justify-content-between">
              <p className="mb-0">Already have an account?</p>
              <a href="/login" className="link-ap" onClick={(e) => { e.preventDefault(); navigate("/login"); }}>
                Login
              </a>
            </div>
            <div className="d-flex align-items-center justify-content-center mt-2">
              <p className="mb-0 me-2">Individual account?</p>
              <a href="/register" className="link-ap" onClick={(e) => { e.preventDefault(); navigate("/register"); }}>
                Register here
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="power-by-box">
        <span className="powered-sec">
          Powered by
          <a href="#" className="ms-2">
            <img src={enlivenLogo} alt="" />
          </a>
        </span>
      </div>
    </div>
  );
};

export default RegisterOrgPage;
