import { useEffect, useState } from "react";
import {
  Award,
  BookOpen,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  CreditCard,
  GraduationCap,
  IdCard,
  Info,
  LogOut,
  MapPin,
  Pin,
  Search,
  Smartphone,
  Tag,
  UserRound,
  UsersRound,
} from "lucide-react";
import StudentIdCard from "./StudentIdCard.jsx";
import StudentAdmitCard from "./StudentAdmitCard.jsx";
import StudentResults from "./StudentResults.jsx";
import "./StudentDashboard.css";

function getStudentValue(value, fallback = "Not provided") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function StudentDashboard({
  showIdCardOnLoad = false,
  showAdmitCardOnLoad = false,
  showResultsOnLoad = false,
}) {
  const [student, setStudent] = useState(null);
  const [profileState, setProfileState] = useState("loading");
  const [profileError, setProfileError] = useState("");
  const [profileRetryCount, setProfileRetryCount] = useState(0);
  const [academyOpen, setAcademyOpen] = useState(!showAdmitCardOnLoad && !showResultsOnLoad);
  const [downloadsOpen, setDownloadsOpen] = useState(showAdmitCardOnLoad || showResultsOnLoad);
  const [notice, setNotice] = useState("");
  const [idCardOpen, setIdCardOpen] = useState(showIdCardOnLoad);
  const [admitCardOpen, setAdmitCardOpen] = useState(showAdmitCardOnLoad);
  const [resultsOpen, setResultsOpen] = useState(showResultsOnLoad);
  const [isSigningOut, setIsSigningOut] = useState(false);

  useEffect(() => {
    document.title = "Student Dashboard | Saveetha Amaravati University";
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadStudentProfile() {
      setProfileState("loading");
      setProfileError("");
      try {
        const response = await fetch("/api/students/me", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const result = await response.json().catch(() => ({}));
        if (response.status === 401) {
          const currentPath = window.location.pathname;
          const returnTo = [
            "/student/dashboard",
            "/student/dashboard/id-card",
            "/student/dashboard/admit-card",
            "/student/dashboard/results",
            "/student-dashboard",
            "/student-dashboard/id-card",
            "/student-dashboard/admit-card",
            "/student-dashboard/results",
          ].includes(currentPath)
            ? currentPath
            : "/student/dashboard";
          window.location.replace(`/login?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }
        if (!response.ok) {
          throw new Error(result.message || "Student profile could not be loaded.");
        }
        if (!result.student || typeof result.student !== "object") {
          throw new Error("Student profile response was invalid.");
        }
        if (result.student.passwordResetRequired) {
          const currentPath = window.location.pathname;
          const returnTo = [
            "/student/dashboard",
            "/student/dashboard/id-card",
            "/student/dashboard/admit-card",
            "/student/dashboard/results",
            "/student-dashboard",
            "/student-dashboard/id-card",
            "/student-dashboard/admit-card",
            "/student-dashboard/results",
          ].includes(currentPath)
            ? currentPath
            : "/student/dashboard";
          window.location.replace(`/student/change-password?returnTo=${encodeURIComponent(returnTo)}`);
          return;
        }
        if (!cancelled) {
          setStudent(result.student);
          setProfileState("ready");
        }
      } catch (error) {
        if (!cancelled) {
          setProfileError(error instanceof Error ? error.message : "Student profile could not be loaded.");
          setProfileState("error");
        }
      }
    }

    loadStudentProfile();
    return () => {
      cancelled = true;
    };
  }, [profileRetryCount]);

  useEffect(() => {
    if (profileState !== "ready") return undefined;

    function getReturnTo() {
      const currentPath = window.location.pathname;
      return [
        "/student/dashboard",
        "/student/dashboard/id-card",
        "/student/dashboard/admit-card",
        "/student/dashboard/results",
        "/student-dashboard",
        "/student-dashboard/id-card",
        "/student-dashboard/admit-card",
        "/student-dashboard/results",
      ].includes(currentPath)
        ? currentPath
        : "/student/dashboard";
    }

    async function verifyActiveSession() {
      try {
        const response = await fetch("/api/students/me?check=1", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (response.status === 401) {
          const result = await response.json().catch(() => ({}));
          const reason = result.code === "SESSION_INACTIVE" ? "inactive" : "expired";
          window.location.replace(`/login?returnTo=${encodeURIComponent(getReturnTo())}&reason=${reason}`);
        }
      } catch {
        // Ignore transient network hiccups during background session check.
      }
    }

    const intervalId = window.setInterval(verifyActiveSession, 60 * 1000);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") verifyActiveSession();
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [profileState]);

  if (profileState === "loading") {
    return <main className="dashboard-auth-state" role="status">Loading student profile...</main>;
  }

  if (profileState === "error" || !student) {
    return (
      <main className="dashboard-auth-state" role="alert">
        <h1>Student profile unavailable</h1>
        <p>{profileError || "Please sign in to access your student profile."}</p>
        <div>
          <button type="button" onClick={() => setProfileRetryCount((count) => count + 1)}>
            Try again
          </button>
          <a href="/login">Student login</a>
        </div>
      </main>
    );
  }

  const studentName = getStudentValue(student.fullName, "Student");
  const studentPhoto = typeof student.photoUrl === "string" ? student.photoUrl.trim() : "";
  const avatarInitials = studentName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const profileDetails = [
    { label: "Full name", value: studentName },
    { label: "Enrollment no", value: getStudentValue(student.enrollmentNo) },
    { label: "Father's name", value: getStudentValue(student.fatherName) },
    { label: "Mother's name", value: getStudentValue(student.motherName) },
  ];
  const contactDetails = [
    { label: "Email", value: getStudentValue(student.email) },
    { label: "Phone", value: getStudentValue(student.phone) },
    { label: "Address", value: getStudentValue(student.address) },
    { label: "Location", value: getStudentValue(student.location, "Andhra Pradesh, India") },
  ];
  const canViewIdCard = student.documentAccess?.idCard !== false;
  const canViewAdmitCard = student.documentAccess?.admitCard !== false;
  const canViewResults = student.documentAccess?.results !== false;

  async function signOut() {
    setIsSigningOut(true);
    setNotice("");
    try {
      const response = await fetch("/api/auth/student/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(result.message || "Sign out failed. Please try again.");
      }
      window.location.replace("/login?reason=signed-out");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Sign out failed. Please try again.");
      setIsSigningOut(false);
    }
  }

  function openProfile() {
    setNotice("");
    setAdmitCardOpen(false);
    setResultsOpen(false);
    setAcademyOpen(true);
  }

  function openIdCard() {
    if (!canViewIdCard) {
      setNotice("ID Card is currently disabled by the administration.");
      return;
    }
    setNotice("");
    setIdCardOpen(true);
  }

  function openAdmitCard() {
    if (!canViewAdmitCard) {
      setNotice("Admit Card is currently disabled by the administration.");
      return;
    }
    setNotice("");
    setIdCardOpen(false);
    setResultsOpen(false);
    setAcademyOpen(false);
    setDownloadsOpen(true);
    setAdmitCardOpen(true);
  }

  function openResults() {
    if (!canViewResults) {
      setNotice("Results are currently disabled by the administration.");
      return;
    }
    setNotice("");
    setIdCardOpen(false);
    setAdmitCardOpen(false);
    setAcademyOpen(false);
    setDownloadsOpen(true);
    setResultsOpen(true);
  }

  const downloadsActive =
    (admitCardOpen && canViewAdmitCard) || (resultsOpen && canViewResults);

  return (
    <div className="student-dashboard">
      <aside className="dashboard-sidebar">
        <div className="dashboard-sidebar-top">
          <span className="dashboard-avatar-small">
            {avatarInitials}
            {studentPhoto && (
              <img
                src={studentPhoto}
                alt=""
                onError={(event) => event.currentTarget.remove()}
              />
            )}
          </span>
          <span className="dashboard-sidebar-name">{studentName.toUpperCase()}</span>
          <Pin size={14} className="dashboard-pin" aria-hidden="true" />
          <ChevronRight size={17} aria-hidden="true" />
        </div>

        <label className="dashboard-search">
          <Search size={15} aria-hidden="true" />
          <input type="search" placeholder="Search..." aria-label="Search dashboard" />
        </label>

        <nav className="dashboard-navigation" aria-label="Student dashboard">
          <button
            type="button"
            className="dashboard-nav-button"
            aria-expanded={academyOpen}
            onClick={() => setAcademyOpen((open) => !open)}
          >
            <GraduationCap size={16} />
            <span>My Academy</span>
            {academyOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
          </button>
          {academyOpen && (
            <div className="dashboard-subnav">
              <button
                type="button"
                className={!downloadsActive ? "is-selected" : undefined}
                onClick={openProfile}
              >
                My Profile
              </button>
              {canViewResults && (
                <button
                  type="button"
                  className={resultsOpen ? "is-selected" : undefined}
                  onClick={openResults}
                >
                  Academic Records
                </button>
              )}
            </div>
          )}

          {(canViewIdCard || canViewAdmitCard || canViewResults) && (
            <>
              <button
                type="button"
                className={`dashboard-nav-button${downloadsActive ? " is-active-group" : ""}`}
                aria-expanded={downloadsOpen}
                onClick={() => setDownloadsOpen((open) => !open)}
              >
                <ClipboardList size={15} />
                <span>Downloads</span>
                {downloadsOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
              </button>
              {downloadsOpen && (
                <div className="dashboard-subnav">
                  {canViewIdCard && <button type="button" onClick={openIdCard}>ID Card</button>}
                  {canViewAdmitCard && (
                    <button
                      type="button"
                      className={admitCardOpen ? "is-active-admit" : undefined}
                      onClick={openAdmitCard}
                    >
                      Admit Card
                    </button>
                  )}
                  {canViewResults && (
                    <button
                      type="button"
                      className={resultsOpen ? "is-active-admit" : undefined}
                      onClick={openResults}
                    >
                      Results
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </nav>

        <div className="dashboard-sidebar-account">
          <span className="dashboard-avatar-tiny">{studentName.charAt(0).toUpperCase() || "S"}</span>
          <span className="dashboard-account-copy">
            <strong>{studentName.toUpperCase()}</strong>
            <small>{getStudentValue(student.email, "No email provided")}</small>
          </span>
          <button
            type="button"
            aria-label={isSigningOut ? "Signing out" : "Sign out"}
            title="Sign out"
            onClick={signOut}
            disabled={isSigningOut}
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <main className={`student-dashboard-main${admitCardOpen && canViewAdmitCard ? " is-admit-card" : ""}${resultsOpen && canViewResults ? " is-results" : ""}`}>
        {admitCardOpen && canViewAdmitCard ? (
          <StudentAdmitCard student={student} />
        ) : resultsOpen && canViewResults ? (
          <StudentResults student={student} />
        ) : (
        <div className="student-dashboard-content">
          <section className="dashboard-welcome" aria-label="Student profile">
            <div className="dashboard-profile-photo" aria-label={`${studentName} profile`}>
              {avatarInitials}
              {studentPhoto && (
                <img
                  src={studentPhoto}
                  alt=""
                  onError={(event) => event.currentTarget.remove()}
                />
              )}
            </div>
            <div className="dashboard-welcome-copy">
              <span>Welcome back</span>
              <h1>{studentName}</h1>
              <p>EN: {getStudentValue(student.enrollmentNo)}</p>
              <div className="dashboard-profile-tags">
                <span className="dashboard-status">Student</span>
                <span>{getStudentValue(student.course, "Course not provided")}</span>
                <span>{getStudentValue(student.stream, "Stream not provided")}</span>
              </div>
            </div>
            <div className="dashboard-card-actions">
              {canViewIdCard && (
                <button type="button" onClick={openIdCard}>
                  <IdCard size={14} /> ID Card
                </button>
              )}
              {canViewAdmitCard && (
                <button type="button" onClick={openAdmitCard}>
                  <CreditCard size={14} /> Admit Card
                </button>
              )}
              {canViewResults && (
                <button type="button" onClick={openResults}>
                  <Award size={14} /> Results
                </button>
              )}
            </div>
          </section>

          {notice && <p className="dashboard-notice" role="status">{notice}</p>}

          <section className="dashboard-stats" aria-label="Student summary">
            <article>
              <CalendarDays className="stat-icon stat-calendar" size={18} />
              <span>Date of birth</span>
              <strong>{getStudentValue(student.dateOfBirth)}</strong>
            </article>
            <article>
              <UsersRound className="stat-icon stat-gender" size={18} />
              <span>Gender</span>
              <strong>{getStudentValue(student.gender)}</strong>
            </article>
            <article>
              <Tag className="stat-icon stat-category" size={18} />
              <span>Category</span>
              <strong>{getStudentValue(student.category)}</strong>
            </article>
            <article>
              <Smartphone className="stat-icon stat-contact" size={18} />
              <span>Contact</span>
              <strong>{getStudentValue(student.phone)}</strong>
            </article>
          </section>

          <div className="dashboard-details-grid">
            <section className="dashboard-info-card">
              <h2><UserRound size={17} /> Personal &amp; Family</h2>
              <dl>
                {profileDetails.map(({ label, value }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="dashboard-info-card">
              <h2><MapPin size={17} /> Contact &amp; Address</h2>
              <dl>
                {contactDetails.map(({ label, value }) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>

          <div className="dashboard-bottom-grid">
            <section className="dashboard-academics">
              <h2><BookOpen size={17} /> Academics</h2>
              <div className="dashboard-academic-items">
                <article>
                  <span>Course</span>
                  <strong>{getStudentValue(student.course)}</strong>
                </article>
                <article>
                  <span>Stream</span>
                  <strong>{getStudentValue(student.stream)}</strong>
                </article>
              </div>
            </section>
            <aside className="dashboard-help">
              <Info size={22} />
              <strong>Need Help?</strong>
              <p>Contact the administration office for assistance with records.</p>
            </aside>
          </div>
        </div>
        )}
      </main>
      {idCardOpen && canViewIdCard && (
        <StudentIdCard
          student={student}
          onClose={() => setIdCardOpen(false)}
        />
      )}
    </div>
  );
}

export default StudentDashboard;
