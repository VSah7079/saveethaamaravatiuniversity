import { useEffect, useState } from "react";
import { GraduationCap, LockKeyhole } from "lucide-react";
import "./StudentPasswordChange.css";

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

function StudentPasswordChange() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSignOut() {
    try {
      await fetch("/api/auth/student/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
    } finally {
      window.location.replace("/login?reason=signed-out");
    }
  }

  useEffect(() => {
    document.title = "Change Student Password | Saveetha Amaravati University";
    let cancelled = false;

    async function verifySession() {
      try {
        const response = await fetch("/api/students/me", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const result = await response.json().catch(() => ({}));
        if (response.status === 401) {
          window.location.replace("/login?returnTo=%2Fstudent%2Fchange-password");
          return;
        }
        if (!response.ok) {
          throw new Error(result.message || "Student session could not be verified.");
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Student session could not be verified.");
        }
      }
    }

    verifySession();
    return () => {
      cancelled = true;
    };
  }, []);

  async function submitChange(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setError("Choose a new password different from your current password.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/auth/student/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (response.status === 401 && !/current password/i.test(result.message || "")) {
        window.location.replace("/login?returnTo=%2Fstudent%2Fchange-password");
        return;
      }
      if (!response.ok) throw new Error(result.message || "Password could not be changed.");
      setMessage(result.message);
      const destination = getStudentDestination();
      window.history.replaceState(null, "", "/");
      window.location.assign(destination);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Password could not be changed.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="student-password-page">
      <section className="student-password-card" aria-labelledby="student-password-title">
        <div className="student-password-icon" aria-hidden="true"><GraduationCap size={27} /></div>
        <h1 id="student-password-title">Set a new password</h1>
        <p>For account security, you can keep or update your password (minimum 4 characters, e.g. your birth year).</p>
        <form onSubmit={submitChange}>
          <label>
            <span>Current password</span>
            <input
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              maxLength={128}
              required
            />
          </label>
          <label>
            <span>New password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={4}
              maxLength={128}
              required
            />
          </label>
          <label>
            <span>Confirm new password</span>
            <input
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              minLength={4}
              maxLength={128}
              required
            />
          </label>
          {error && <p className="student-password-error" role="alert">{error}</p>}
          {message && <p className="student-password-success" role="status">{message}</p>}
          <button type="submit" disabled={saving}>
            <LockKeyhole size={16} /> {saving ? "Saving..." : "Change password"}
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            disabled={saving}
            style={{ background: "#eef2f7", color: "#17264f" }}
          >
            Sign out
          </button>
        </form>
      </section>
    </main>
  );
}

export default StudentPasswordChange;
