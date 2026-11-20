import SubmitButton from "@components/ui/form/SubmitButton";
import { showError } from "@components/ui/toast/toastNotification";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@context/AuthContext";
import enlivenLogo from "@images/enliven-logo.svg";
import mailIcon from "@images/mail-icon-16.svg";
import mailSpotLogo from "@images/mailspot-login-logo.svg";
import passwordHideIcon from "@images/password-hide-icon-16.svg";
import lockIcon from "@images/password-icon-16.svg";
import passwordShowIcon from "@images/password-show-icon-16.svg";
import successfullyIcon from "@images/successfully-icon-red.svg";
import { loginUser } from "@services/login/loginService";
import { getTenant } from "@utils/tenantUtil";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { loginSchema, type LoginFormValues } from "./login.schema";

export const AUTH_STORAGE_KEYS = ["email", "token", "username", "id"] as const;

export const REMEMBERED_EMAIL_KEY = "rememberedEmail";
export const getAuthStorage = (): Storage =>
  localStorage.getItem("token") ? localStorage : sessionStorage;

const LoginPage = () => {
  const navigate = useNavigate();
  const { setAuth } = useAuth();
  const [showPassword, setShowPassword] = useState(true);

  // Org vs personal is decided only by the hostname:
  //   malabar.localhost → org login (getTenant() = "malabar")
  //   enliven.localhost / localhost → personal only (no Organization tab)
  const urlTenant = getTenant();
  const isOrgLogin = !!urlTenant;

  const redirectToRegister = () => navigate("/register");
  const redirectToForgot = () => navigate("/forgot");
  const togglePasswordVisibility = () => setShowPassword(!showPassword);

  const rememberedEmail = localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? "";

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onSubmit",
    defaultValues: {
      email: "",
      password: "",
      rememberMe: !!rememberedEmail,
    },
  });

  useEffect(() => {
    if (rememberedEmail) {
      reset({ email: rememberedEmail, password: "", rememberMe: true });
    }
  }, []);

  const onSubmit = async (data: LoginFormValues) => {
    const effectiveSlug = (urlTenant || "").trim().toLowerCase();

    try {
      // Org host → persist slug for X-Org-Slug; personal host → clear it
      if (isOrgLogin && effectiveSlug) {
        localStorage.setItem("ms_org_slug", effectiveSlug);
      } else {
        localStorage.removeItem("ms_org_slug");
      }

      const response = await loginUser(data);

      if (response.statusCode === 200) {
        const {
          email,
          token,
          username,
          id,
          workspaceType,
          orgId: _orgId,
          orgRole: _orgRole,
          onboardingRequired,
          orgName,
          slug,
        } = response.data;

        // Clear both storages first
        AUTH_STORAGE_KEYS.forEach((key) => {
          localStorage.removeItem(key);
          sessionStorage.removeItem(key);
        });

        // Store legacy keys
        localStorage.setItem("email", email);
        localStorage.setItem("token", token);
        localStorage.setItem("username", username);
        localStorage.setItem("id", id);

        const resolvedSlug =
          slug || (workspaceType === "org" ? effectiveSlug || null : null);

        setAuth({
          token,
          orgSlug: resolvedSlug || null,
          onboardingRequired: !!onboardingRequired,
          orgName: orgName || null,
        });

        if (data.rememberMe) {
          localStorage.setItem(REMEMBERED_EMAIL_KEY, email);
        } else {
          localStorage.removeItem(REMEMBERED_EMAIL_KEY);
        }

        if (onboardingRequired) {
          navigate("/register");
        } else {
          window.location.href = "/mail/INBOX";
        }
      } else {
        if (!isOrgLogin) localStorage.removeItem("ms_org_slug");
        showError(
          response.data?.data?.error ||
            response.data?.error ||
            response.message ||
            "Something went wrong!"
        );
      }
    } catch (error: any) {
      if (!isOrgLogin) localStorage.removeItem("ms_org_slug");
      if (error?.isRateLimit) {
        showError(error.message || "Too many requests. Please try again later.");
      } else {
        showError(error.message || "Invalid credentials or something went wrong!");
      }
    }
  };

  return (
    <div className="col-md-6 p-0">
      <div className="login-main-right-section h-100vh overflow-auto h-100vh align-items-center">
        <div className="login-box-main mt-0">
          <a className="brand-logo-login">
            <img src={mailSpotLogo} alt="" />
          </a>

          {/* Org host only — personal hosts (enliven / localhost) have no org tab */}
          {isOrgLogin && (
            <p className="sub-input-label mb-3" style={{ marginTop: 0 }}>
              Signing in to organization <strong>{urlTenant}</strong>
            </p>
          )}

          <form onSubmit={(e) => e.preventDefault()}>
            {/* ── Email ── */}
            <div className="form-group">
              <label className="control-label required">Email</label>
              <div className="input-group2 icon-left2">
                <div className="input-control">
                  <div className="input-icon-add">
                    <Controller
                      name="email"
                      control={control}
                      render={({ field }) => (
                        <input
                          type="text"
                          id="email"
                          className="form-control"
                          placeholder="Enter your email"
                          {...field}
                        />
                      )}
                    />
                    <img src={mailIcon} alt="" className="input-icon-1" />
                  </div>
                </div>
              </div>
              {errors.email && (
                <span className="invalid-feedback" style={{ display: "block" }}>
                  {errors.email.message}
                </span>
              )}
            </div>

            {/* ── Password ── */}
            <div className="form-group">
              <div className="d-flex align-items-center justify-content-between">
                <label className="control-label required">Password</label>
                <a
                  href="#"
                  className="link-ap"
                  onClick={redirectToForgot}
                  tabIndex={-1}
                >
                  Forgot?
                </a>
              </div>
              <div className="input-group2 icon-left2 icon-right2 password-show-hide">
                <div className="input-control">
                  <div className="input-icon-add">
                    <Controller
                      name="password"
                      control={control}
                      render={({ field }) => (
                        <input
                          type={showPassword ? "password" : "text"}
                          id="password"
                          className="form-control"
                          placeholder="Enter your password"
                          {...field}
                        />
                      )}
                    />
                    <img src={lockIcon} alt="" className="input-icon-1" />
                    <img
                      src={showPassword ? passwordHideIcon : passwordShowIcon}
                      alt={showPassword ? "Hide Password" : "Show Password"}
                      className="input-icon-2"
                      id="togglePassword"
                      style={{ cursor: "pointer" }}
                      onClick={togglePasswordVisibility}
                    />
                  </div>
                </div>
              </div>
              {errors.password && (
                <span className="invalid-feedback" style={{ display: "block" }}>
                  {errors.password.message}
                </span>
              )}
            </div>

            {/* ── Remember Me ── */}
            <div className="form-group d-flex align-items-center">
              <div className="mail-received-check-btn me-2">
                <div className="checkbox-custom table-check">
                  <Controller
                    name="rememberMe"
                    control={control}
                    render={({ field }) => (
                      <input
                        type="checkbox"
                        id="rememberMe"
                        className="form-control"
                        checked={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                      />
                    )}
                  />
                  <label htmlFor="rememberMe" className="label-text" />
                </div>
              </div>
              <label
                htmlFor="rememberMe"
                className="control-label m-0 all-day-chaeck"
              >
                Remember me
              </label>
            </div>

            <div
              className="successfully-error-box error d-none"
              id="loginError-box"
            >
              <div className="status-message">
                <img src={successfullyIcon} alt="" className="me-2" />
                <span id="loginError" />
              </div>
            </div>

            <div className="login-btn">
              <SubmitButton
                type="submit"
                className="btn-new w-100 loading-spinner"
                onClick={handleSubmit(onSubmit)}
              >
                {isOrgLogin ? "Sign in to Organization" : "Login"}
              </SubmitButton>
            </div>
          </form>

          <hr />
          <div className="d-flex align-items-center justify-content-between">
            <p className="mb-0">Don't have an account?</p>
            <a href="#" className="link-ap" onClick={redirectToRegister}>
              Register
            </a>
          </div>
          <div className="d-flex align-items-center justify-content-center mt-2">
            <p className="mb-0 me-2">Create an organization?</p>
            <a
              href="/register-org"
              className="link-ap"
              onClick={(e) => {
                e.preventDefault();
                navigate("/register-org");
              }}
            >
              Register Org
            </a>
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

export default LoginPage;
