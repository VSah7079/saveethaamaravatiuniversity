import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail } from "lucide-react";
import "./PortalLogin.css";

function PortalLogin({ title, description, portalName, icon: Icon = GraduationCap }) {
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    document.title = `${title} | Saveetha Amaravati University`;
  }, [title]);

  function getStudentDestination() {
    const requestedPath = new URLSearchParams(window.location.search).get("returnTo");
    return [
      "/student/dashboard",
      "/student/dashboard/id-card",
      "/student/dashboard/admit-card",
      "/student/dashboard/results",
      "/student-dashboard",
      "/student-dashboard/id-card",
      "/student-dashboard/admit-card",
      "/student-dashboard/results",
    ].includes(requestedPath)
      ? requestedPath
      : "/student/dashboard";
  }

  function getAdminDestination() {
    return "/admin/dashboard";
  }

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const reason = params.get("reason");
    if (reason === "inactive") {
      setMessage("You were signed out after inactivity. Please sign in again.");
    } else if (reason === "expired") {
      setMessage("Your session has expired. Please sign in again.");
    } else if (reason === "signed-out") {
      setMessage("You have been signed out safely.");
    }

    if (portalName !== "Student portal" && portalName !== "Administrator portal") {
      return undefined;
    }

    let cancelled = false;
    const isStudent = portalName === "Student portal";

    async function redirectIfAuthenticated(fromBackForward = false) {
      try {
        const response = await fetch(
          isStudent ? "/api/auth/session" : "/api/auth/session?scope=admin",
          {
            headers: { Accept: "application/json" },
            cache: "no-store",
          },
        );
        if (cancelled || !response.ok) return;
        const result = await response.json().catch(() => ({}));
        if (!result.authenticated) return;
        if (isStudent && result.student?.passwordResetRequired) {
          const returnTo = getStudentDestination();
          window.location.replace(`/student/change-password?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }
        const target = isStudent
          ? (fromBackForward ? "/" : getStudentDestination())
          : getAdminDestination();
        window.location.replace(target);
      } catch {
        // Ignore transient network errors while checking existing session.
      }
    }

    redirectIfAuthenticated(false);

    function handlePageShow(event) {
      if (event.persisted) redirectIfAuthenticated(true);
    }
    window.addEventListener("pageshow", handlePageShow);

    return () => {
      cancelled = true;
      window.removeEventListener("pageshow", handlePageShow);
    };
  }, [portalName]);

  async function handleSubmit(event) {
    event.preventDefault();
    if (portalName === "Student portal" || portalName === "Administrator portal") {
      const formData = new FormData(event.currentTarget);
      setMessage("");
      setIsSubmitting(true);
      try {
        const isStudent = portalName === "Student portal";
        const response = await fetch(
          isStudent ? "/api/auth/student/login" : "/api/auth/admin/login",
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              email: formData.get("email"),
              password: formData.get("password"),
            }),
          },
        );
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(result.message || "Sign-in failed. Please try again.");
        }
        if (isStudent && result.passwordResetRequired) {
          const returnTo = getStudentDestination();
          window.location.replace(`/student/change-password?returnTo=${encodeURIComponent(returnTo)}`);
        } else {
          const destination = isStudent ? getStudentDestination() : getAdminDestination();
          window.history.replaceState(null, "", "/");
          window.location.assign(destination);
        }
      } catch (error) {
        setMessage(error instanceof Error ? error.message : "Sign-in failed. Please try again.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }
    event.currentTarget.reset();
    setPasswordVisible(false);
    setMessage(`${portalName} sign-in is not configured yet. Please contact the university for access.`);
  }

  return (
    <main className="portal-login-page">
      <section className="portal-login-card" aria-labelledby="portal-login-title">
        <div className="portal-login-icon" aria-hidden="true">
          <Icon size={30} strokeWidth={2.5} />
        </div>
        <header className="portal-login-heading">
          <h1 id="portal-login-title">{title}</h1>
          <p>{description}</p>
        </header>

        <form className="portal-login-form" onSubmit={handleSubmit} aria-busy={isSubmitting}>
          <label className="portal-login-field">
            <span>Email Address</span>
            <span className="portal-login-input">
              <Mail size={18} aria-hidden="true" />
              <input
                type="email"
                name="email"
                autoComplete="username"
                placeholder="Enter your email"
                aria-label="Email Address"
                maxLength={254}
                required
                disabled={isSubmitting}
              />
            </span>
          </label>

          <label className="portal-login-field">
            <span>Password</span>
            <span className="portal-login-input">
              <LockKeyhole size={18} aria-hidden="true" />
              <input
                type={passwordVisible ? "text" : "password"}
                name="password"
                autoComplete="current-password"
                placeholder="••••••••"
                aria-label="Password"
                required
                maxLength={128}
                disabled={isSubmitting}
              />
              <button
                className="portal-login-toggle"
                type="button"
                aria-label={passwordVisible ? "Hide password" : "Show password"}
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>

          <button className="portal-login-submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Signing in..." : "Sign In"} <ArrowRight size={19} strokeWidth={2.5} />
          </button>
          {message && <p className="portal-login-message" role="status">{message}</p>}
        </form>
      </section>
    </main>
  );
}

export default PortalLogin;
