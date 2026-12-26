import { useEffect, useRef, useState } from "react";
import { Copy, Eye, EyeOff, KeyRound, LogOut, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import "./AdminDashboard.css";

const defaultDocumentAccess = {
  idCard: true,
  admitCard: true,
  results: true,
};

const emptyStudent = {
  enrollmentNo: "",
  fullName: "",
  fatherName: "",
  motherName: "",
  course: "",
  stream: "",
  rollNo: "",
  academicSession: "",
  year: "",
  semester: "",
  examSchedule: [],
  admitCards: [],
  results: [],
  documentAccess: { ...defaultDocumentAccess },
  address: "",
  location: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  photoUrl: "",
};

function computeSemesterTotals(subjects = []) {
  const sum = (key) => {
    const nums = subjects
      .map((s) => (s[key] === "" || s[key] === null || s[key] === undefined ? null : Number(s[key])))
      .filter((n) => n !== null && Number.isFinite(n));
    return nums.length === 0 ? "—" : nums.reduce((acc, n) => acc + n, 0);
  };
  const theoryMax = sum("theoryMax");
  const theoryObtained = sum("theoryObtained");
  const practicalMax = sum("practicalMax");
  const practicalObtained = sum("practicalObtained");
  const total =
    theoryObtained === "—" && practicalObtained === "—"
      ? "—"
      : (theoryObtained === "—" ? 0 : theoryObtained) + (practicalObtained === "—" ? 0 : practicalObtained);
  return { theoryMax, theoryObtained, practicalMax, practicalObtained, total };
}

const yearOptions = ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year"];

function getYearSelectOptions(currentValue) {
  const value = String(currentValue ?? "").trim();
  if (value && !yearOptions.includes(value)) {
    return [value, ...yearOptions];
  }
  return yearOptions;
}

const semesterOptions = Array.from({ length: 10 }, (_, index) => String(index + 1));

function getSemesterSelectOptions(currentValue) {
  const value = String(currentValue ?? "").trim();
  if (value && !semesterOptions.includes(value)) {
    return [value, ...semesterOptions];
  }
  return semesterOptions;
}

const profileFields = [
  ["enrollmentNo", "Enrollment number", true],
  ["fullName", "Full name", true],
  ["fatherName", "Father's name", false],
  ["motherName", "Mother's name", false],
  ["course", "Course", true],
  ["stream", "Stream", true],
  ["rollNo", "Roll number", false],
  ["academicSession", "Academic session", false],
  ["year", "Year", false],
  ["semester", "Semester", false],
  ["email", "Student email", true],
  ["phone", "Phone number", false],
  ["dateOfBirth", "Date of birth", false],
  ["gender", "Gender", false],
  ["category", "Category", false],
  ["location", "Location", false],
  ["address", "Address", false],
  ["photoUrl", "Photo URL", false],
];

async function responseJson(response) {
  return response.json().catch(() => ({}));
}

function redirectToLogin(reason = "") {
  const reasonQuery = reason ? `&reason=${encodeURIComponent(reason)}` : "";
  window.location.replace(`/admin/login?returnTo=%2Fadmin%2Fdashboard${reasonQuery}`);
}

function AdminDashboard() {
  const [admin, setAdmin] = useState(null);
  const [students, setStudents] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState(emptyStudent);
  const [editingId, setEditingId] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [storedPhotoPath, setStoredPhotoPath] = useState("");
  const photoInputRef = useRef(null);
  const [csvFile, setCsvFile] = useState(null);
  const [credentials, setCredentials] = useState([]);
  const [importErrors, setImportErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [importing, setImporting] = useState(false);
  const [busyStudentId, setBusyStudentId] = useState("");
  const [passwordModalStudent, setPasswordModalStudent] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState("");
  const [newPasswordVisible, setNewPasswordVisible] = useState(false);
  const [passwordModalError, setPasswordModalError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    document.title = "Student Administration | Saveetha Amaravati University";
  }, []);

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreviewUrl(storedPhotoPath || form.photoUrl);
      return undefined;
    }
    const previewUrl = URL.createObjectURL(photoFile);
    setPhotoPreviewUrl(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [form.photoUrl, photoFile, storedPhotoPath]);

  useEffect(() => {
    let cancelled = false;

    async function loadAdminData() {
      setLoading(true);
      setError("");
      try {
        const adminResponse = await fetch("/api/admin/me", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const adminResult = await responseJson(adminResponse);
        if (adminResponse.status === 401) {
          redirectToLogin();
          return;
        }
        if (!adminResponse.ok) {
          throw new Error(adminResult.message || "Admin session could not be verified.");
        }

        const query = new URLSearchParams({ page: String(page) });
        if (search) query.set("search", search);
        const studentsResponse = await fetch(`/api/admin/students?${query}`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const studentsResult = await responseJson(studentsResponse);
        if (studentsResponse.status === 401) {
          redirectToLogin();
          return;
        }
        if (!studentsResponse.ok) {
          throw new Error(studentsResult.message || "Student records could not be loaded.");
        }

        if (!cancelled) {
          setAdmin(adminResult.admin);
          setStudents(studentsResult.students);
          setTotal(studentsResult.total);
          setPages(studentsResult.pages);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(requestError instanceof Error ? requestError.message : "Admin data could not be loaded.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAdminData();
    return () => {
      cancelled = true;
    };
  }, [page, reloadCount, search]);

  useEffect(() => {
    if (!admin) return undefined;

    async function verifyActiveSession() {
      try {
        const response = await fetch("/api/admin/me?check=1", {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (response.status === 401) {
          const result = await response.json().catch(() => ({}));
          redirectToLogin(result.code === "SESSION_INACTIVE" ? "inactive" : "expired");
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
  }, [admin]);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  function updateExamField(index, key, value) {
    setForm((current) => ({
      ...current,
      examSchedule: current.examSchedule.map((paper, paperIndex) =>
        paperIndex === index ? { ...paper, [key]: value } : paper,
      ),
    }));
  }

  function addExamPaper() {
    setForm((current) => ({
      ...current,
      examSchedule: [
        ...current.examSchedule,
        { subjectCode: "", subjectName: "", examDate: "", timing: "" },
      ],
    }));
  }

  function removeExamPaper(index) {
    setForm((current) => ({
      ...current,
      examSchedule: current.examSchedule.filter((_paper, paperIndex) => paperIndex !== index),
    }));
  }

  function toggleDocumentAccess(key) {
    setForm((current) => ({
      ...current,
      documentAccess: {
        ...defaultDocumentAccess,
        ...current.documentAccess,
        [key]: !current.documentAccess?.[key],
      },
    }));
  }

  function addAdmitCardEntry() {
    setForm((current) => {
      const usedYears = new Set(current.admitCards.map((entry) => String(entry.year || "").trim()));
      const preferredYear = String(current.year || "").trim();
      const nextYear = preferredYear && !usedYears.has(preferredYear)
        ? preferredYear
        : yearOptions.find((option) => !usedYears.has(option)) || preferredYear || "1st Year";
      return {
        ...current,
        admitCards: [
          ...current.admitCards,
          {
            year: nextYear,
            semester: current.semester || "",
            academicSession: current.academicSession || "",
            papers: [{ subjectCode: "", subjectName: "", examDate: "", timing: "" }],
          },
        ],
      };
    });
  }

  function updateAdmitCardField(cardIndex, key, value) {
    setForm((current) => ({
      ...current,
      admitCards: current.admitCards.map((entry, idx) =>
        idx === cardIndex ? { ...entry, [key]: value } : entry,
      ),
    }));
  }

  function removeAdmitCardEntry(cardIndex) {
    setForm((current) => ({
      ...current,
      admitCards: current.admitCards.filter((_entry, idx) => idx !== cardIndex),
    }));
  }

  function addAdmitCardPaper(cardIndex) {
    setForm((current) => ({
      ...current,
      admitCards: current.admitCards.map((entry, idx) =>
        idx === cardIndex
          ? {
              ...entry,
              papers: [
                ...entry.papers,
                { subjectCode: "", subjectName: "", examDate: "", timing: "" },
              ],
            }
          : entry,
      ),
    }));
  }

  function updateAdmitCardPaper(cardIndex, paperIndex, key, value) {
    setForm((current) => ({
      ...current,
      admitCards: current.admitCards.map((entry, idx) =>
        idx === cardIndex
          ? {
              ...entry,
              papers: entry.papers.map((paper, pIdx) =>
                pIdx === paperIndex ? { ...paper, [key]: value } : paper,
              ),
            }
          : entry,
      ),
    }));
  }

  function removeAdmitCardPaper(cardIndex, paperIndex) {
    setForm((current) => ({
      ...current,
      admitCards: current.admitCards.map((entry, idx) =>
        idx === cardIndex
          ? {
              ...entry,
              papers: entry.papers.filter((_paper, pIdx) => pIdx !== paperIndex),
            }
          : entry,
      ),
    }));
  }

  function addResultSemester() {
    setForm((current) => {
      const used = new Set(current.results.map((entry) => String(entry.semester || "").trim()));
      const preferred = String(current.semester || "").trim();
      const nextSem = preferred && !used.has(preferred)
        ? preferred
        : semesterOptions.find((option) => !used.has(option)) || preferred || "1";
      return {
        ...current,
        results: [
          ...current.results,
          {
            year: current.year || "",
            semester: nextSem,
            academicSession: current.academicSession || "",
            subjects: [
              {
                subjectCode: "",
                subjectName: "",
                theoryMax: 70,
                theoryObtained: "",
                practicalMax: 30,
                practicalObtained: "",
              },
            ],
          },
        ],
      };
    });
  }

  function updateResultSemester(semIndex, key, value) {
    setForm((current) => ({
      ...current,
      results: current.results.map((entry, idx) =>
        idx === semIndex ? { ...entry, [key]: value } : entry,
      ),
    }));
  }

  function removeResultSemester(semIndex) {
    setForm((current) => ({
      ...current,
      results: current.results.filter((_entry, idx) => idx !== semIndex),
    }));
  }

  function addResultSubject(semIndex) {
    setForm((current) => ({
      ...current,
      results: current.results.map((entry, idx) =>
        idx === semIndex
          ? {
              ...entry,
              subjects: [
                ...entry.subjects,
                {
                  subjectCode: "",
                  subjectName: "",
                  theoryMax: 70,
                  theoryObtained: "",
                  practicalMax: 30,
                  practicalObtained: "",
                },
              ],
            }
          : entry,
      ),
    }));
  }

  function updateResultSubject(semIndex, subIndex, key, value) {
    setForm((current) => ({
      ...current,
      results: current.results.map((entry, idx) =>
        idx === semIndex
          ? {
              ...entry,
              subjects: entry.subjects.map((subject, sIdx) =>
                sIdx === subIndex ? { ...subject, [key]: value } : subject,
              ),
            }
          : entry,
      ),
    }));
  }

  function removeResultSubject(semIndex, subIndex) {
    setForm((current) => ({
      ...current,
      results: current.results.map((entry, idx) =>
        idx === semIndex
          ? {
              ...entry,
              subjects: entry.subjects.filter((_subject, sIdx) => sIdx !== subIndex),
            }
          : entry,
      ),
    }));
  }

  function copySubjectsFromExamSchedule(semIndex) {
    const sourcePapers = form.admitCards[0]?.papers?.length
      ? form.admitCards[0].papers
      : form.examSchedule;
    if (!sourcePapers.length) return;
    setForm((current) => ({
      ...current,
      results: current.results.map((entry, idx) =>
        idx === semIndex
          ? {
              ...entry,
              subjects: sourcePapers.map((paper) => ({
                subjectCode: paper.subjectCode || "",
                subjectName: paper.subjectName || "",
                theoryMax: 70,
                theoryObtained: "",
                practicalMax: 30,
                practicalObtained: "",
              })),
            }
          : entry,
      ),
    }));
  }

  function startCreate() {
    setEditingId("");
    setForm({
      ...emptyStudent,
      documentAccess: { ...defaultDocumentAccess },
    });
    setPhotoFile(null);
    setStoredPhotoPath("");
    if (photoInputRef.current) photoInputRef.current.value = "";
    setNotice("");
    setError("");
  }

  function startEdit(student) {
    setEditingId(student.id);
    const studentForm = {
      ...emptyStudent,
      ...Object.fromEntries(
        Object.keys(emptyStudent)
          .map((key) => [key, student[key] ?? ""]),
      ),
    };
    studentForm.examSchedule = Array.isArray(student.examSchedule) ? student.examSchedule : [];
    studentForm.admitCards = Array.isArray(student.admitCards) && student.admitCards.length > 0
      ? student.admitCards.map((entry) => ({
          year: entry.year || "",
          semester: entry.semester || "",
          academicSession: entry.academicSession || "",
          papers: Array.isArray(entry.papers) ? entry.papers : [],
        }))
      : studentForm.examSchedule.length > 0
        ? [{
            year: student.year || "",
            semester: student.semester || "",
            academicSession: student.academicSession || "",
            papers: studentForm.examSchedule,
          }]
        : [];
    studentForm.results = Array.isArray(student.results)
      ? student.results.map((entry) => ({
          year: entry.year || "",
          semester: entry.semester || "",
          academicSession: entry.academicSession || "",
          subjects: Array.isArray(entry.subjects)
            ? entry.subjects.map((subject) => ({
                subjectCode: subject.subjectCode || "",
                subjectName: subject.subjectName || "",
                theoryMax: subject.theoryMax ?? "",
                theoryObtained: subject.theoryObtained ?? "",
                practicalMax: subject.practicalMax ?? "",
                practicalObtained: subject.practicalObtained ?? "",
              }))
            : [],
        }))
      : [];
    studentForm.documentAccess = {
      idCard: student.documentAccess?.idCard !== false,
      admitCard: student.documentAccess?.admitCard !== false,
      results: student.documentAccess?.results !== false,
    };
    setForm(studentForm);
    setPhotoFile(null);
    setStoredPhotoPath(student.photoPath || "");
    if (photoInputRef.current) photoInputRef.current.value = "";
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function submitStudent(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload = new FormData();
      const normalizedResults = form.results.map((entry) => ({
        year: entry.year || "",
        semester: entry.semester,
        academicSession: entry.academicSession,
        subjects: entry.subjects.map((subject) => ({
          subjectCode: subject.subjectCode,
          subjectName: subject.subjectName,
          theoryMax: subject.theoryMax === "" ? null : Number(subject.theoryMax),
          theoryObtained: subject.theoryObtained === "" ? null : Number(subject.theoryObtained),
          practicalMax: subject.practicalMax === "" ? null : Number(subject.practicalMax),
          practicalObtained: subject.practicalObtained === "" ? null : Number(subject.practicalObtained),
        })),
      }));
      const syncedExamSchedule = form.admitCards.length > 0
        ? (form.admitCards[0].papers || [])
        : form.examSchedule;
      Object.entries(form).forEach(([key, value]) => {
        if (key === "examSchedule") {
          payload.append(key, JSON.stringify(syncedExamSchedule));
        } else if (key === "admitCards") {
          payload.append(key, JSON.stringify(value));
        } else if (key === "results") {
          payload.append(key, JSON.stringify(normalizedResults));
        } else if (key === "documentAccess") {
          payload.append(key, JSON.stringify(value));
        } else {
          payload.append(key, String(value ?? ""));
        }
      });
      if (photoFile) payload.append("photo", photoFile);
      const response = await fetch(
        editingId ? `/api/admin/students/${editingId}` : "/api/admin/students",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { Accept: "application/json" },
          body: payload,
        },
      );
      const result = await responseJson(response);
      if (response.status === 401) {
        redirectToLogin();
        return;
      }
      if (!response.ok) throw new Error(result.message || "Student record could not be saved.");

      setNotice(result.message);
      if (result.credentials?.length) {
        setCredentials((current) => [...current, ...result.credentials]);
      }
      setForm({
        ...emptyStudent,
        documentAccess: { ...defaultDocumentAccess },
      });
      setEditingId("");
      setPhotoFile(null);
      setStoredPhotoPath("");
      if (photoInputRef.current) photoInputRef.current.value = "";
      formElement.reset();
      setReloadCount((count) => count + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Student record could not be saved.");
    } finally {
      setSaving(false);
    }
  }

  async function importStudents(event) {
    event.preventDefault();
    if (!csvFile) return;
    const formElement = event.currentTarget;
    setImporting(true);
    setError("");
    setNotice("");
    setImportErrors([]);
    try {
      const response = await fetch("/api/admin/students/import", {
        method: "POST",
        headers: { "Content-Type": "text/csv", Accept: "application/json" },
        body: await csvFile.text(),
      });
      const result = await responseJson(response);
      if (response.status === 401) {
        redirectToLogin();
        return;
      }
      if (result.credentials?.length) {
        setCredentials((current) => [...current, ...result.credentials]);
      }
      if (result.rejected) setImportErrors(result.rejected);
      if (!response.ok) {
        throw new Error(result.message || "Student import could not be completed.");
      }
      setNotice(result.message);
      setCsvFile(null);
      formElement.reset();
      setReloadCount((count) => count + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Student import could not be completed.");
    } finally {
      setImporting(false);
    }
  }

  async function changeStudentStatus(student) {
    const status = student.status === "active" ? "suspended" : "active";
    setBusyStudentId(student.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/students/${student.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ status }),
      });
      const result = await responseJson(response);
      if (response.status === 401) {
        redirectToLogin();
        return;
      }
      if (!response.ok) throw new Error(result.message || "Student status could not be changed.");
      setNotice(result.message);
      setReloadCount((count) => count + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Student status could not be changed.");
    } finally {
      setBusyStudentId("");
    }
  }

  function openResetPasswordModal(student) {
    setPasswordModalStudent(student);
    setNewPasswordInput("");
    setNewPasswordVisible(false);
    setPasswordModalError("");
  }

  function closeResetPasswordModal() {
    setPasswordModalStudent(null);
    setNewPasswordInput("");
    setNewPasswordVisible(false);
    setPasswordModalError("");
  }

  async function submitResetPassword(event) {
    event.preventDefault();
    if (!passwordModalStudent) return;
    const trimmed = newPasswordInput.trim();
    if (trimmed.length < 4 || trimmed.length > 128) {
      setPasswordModalError("Enter a new password of at least 4 digits/characters.");
      return;
    }

    setBusyStudentId(passwordModalStudent.id);
    setPasswordModalError("");
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/students/${passwordModalStudent.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ newPassword: trimmed }),
      });
      const result = await responseJson(response);
      if (response.status === 401) {
        redirectToLogin();
        return;
      }
      if (!response.ok) throw new Error(result.message || "Password could not be updated.");
      setNotice(result.message || "Student password updated.");
      closeResetPasswordModal();
      setReloadCount((count) => count + 1);
    } catch (requestError) {
      setPasswordModalError(requestError instanceof Error ? requestError.message : "Password could not be updated.");
    } finally {
      setBusyStudentId("");
    }
  }

  async function deleteStudent(student) {
    if (!window.confirm(`Permanently delete ${student.fullName} (${student.enrollmentNo})? This cannot be undone.`)) {
      return;
    }
    setBusyStudentId(student.id);
    setError("");
    setNotice("");
    try {
      const response = await fetch(`/api/admin/students/${student.id}`, {
        method: "DELETE",
        headers: { Accept: "application/json" },
      });
      const result = await responseJson(response);
      if (response.status === 401) {
        redirectToLogin();
        return;
      }
      if (!response.ok) throw new Error(result.message || "Student record could not be deleted.");
      if (editingId === student.id) startCreate();
      setNotice(result.message || "Student record deleted.");
      setReloadCount((count) => count + 1);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Student record could not be deleted.");
    } finally {
      setBusyStudentId("");
    }
  }

  function downloadCredentials() {
    const data = credentials.map((credential) => ({
      loginEmail: credential.email,
      enrollmentNo: credential.enrollmentNo,
      temporaryPassword: credential.temporaryPassword,
      changePasswordAtNextLogin: true,
    }));
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `student-temporary-credentials-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function clearCredentials() {
    setCredentials([]);
  }

  async function signOut() {
    setBusyStudentId("admin");
    try {
      const response = await fetch("/api/auth/admin/logout", {
        method: "POST",
        headers: { Accept: "application/json" },
      });
      const result = await responseJson(response);
      if (!response.ok) throw new Error(result.message || "Admin sign out failed.");
      window.location.replace("/admin/login?reason=signed-out");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Admin sign out failed.");
      setBusyStudentId("");
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  if (loading && !admin) {
    return <main className="admin-page-state" role="status">Loading administration portal...</main>;
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <div className="admin-header-brand">
          <span className="admin-brand-icon"><UserRound size={20} /></span>
          <div>
            <strong>Student Administration</strong>
            <span>Saveetha Amaravati University</span>
          </div>
        </div>
        <div className="admin-header-account">
          <span>{admin?.fullName || admin?.email}</span>
          <button type="button" onClick={signOut} disabled={busyStudentId === "admin"}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>

      <div className="admin-content">
        <section className="admin-intro">
          <div>
            <p>ADMIN CONTROL</p>
            <h1>Student records</h1>
            <span>Manage profiles, document visibility, admit card schedules, and semester marksheets from one place.</span>
          </div>
          <strong>{total} {total === 1 ? "student" : "students"}</strong>
        </section>

        {error && <p className="admin-message admin-message-error" role="alert">{error}</p>}
        {notice && <p className="admin-message admin-message-success" role="status">{notice}</p>}
        {credentials.length > 0 && (
          <section className="admin-credentials" aria-label="Temporary student credentials">
            <div>
              <strong>{credentials.length} temporary credential{credentials.length === 1 ? "" : "s"} ready</strong>
              <span>Passwords are shown once and held only in this page until you clear it or leave.</span>
              <span>Download and deliver this file securely; delete it after distribution. If lost, reset the student's password.</span>
            </div>
            <button type="button" onClick={downloadCredentials}>Download credentials JSON</button>
            <button type="button" className="admin-secondary-button" onClick={clearCredentials}>Clear</button>
          </section>
        )}

        <section className="admin-form-card" aria-labelledby="student-form-title">
          <div className="admin-card-heading">
            <div>
              <span className="admin-section-kicker">{editingId ? "EDIT RECORD" : "NEW RECORD"}</span>
              <h2 id="student-form-title">{editingId ? "Update student" : "Add student"}</h2>
            </div>
            {editingId ? (
              <button type="button" className="admin-secondary-button" onClick={startCreate}>
                <X size={15} /> Cancel edit
              </button>
            ) : (
              <span className="admin-required-note">* Required fields</span>
            )}
          </div>

          <form onSubmit={submitStudent}>
            <div className="admin-fields-grid">
              {profileFields.map(([key, label, required]) => (
                <label className={`admin-field ${key === "address" ? "admin-field-wide" : ""}`} key={key}>
                  <span>{label}{required && <b> *</b>}</span>
                  {key === "year" ? (
                    <select
                      name={key}
                      value={form[key]}
                      onChange={updateField}
                      required={required}
                    >
                      <option value="">Select year</option>
                      {getYearSelectOptions(form[key]).map((option) => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  ) : key === "semester" ? (
                    <select
                      name={key}
                      value={form[key]}
                      onChange={updateField}
                      required={required}
                    >
                      <option value="">Select semester</option>
                      {getSemesterSelectOptions(form[key]).map((option) => (
                        <option key={option} value={option}>
                          {/^\d+$/.test(option) ? `Semester ${option}` : option}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type={key === "email" ? "email" : key === "dateOfBirth" ? "date" : "text"}
                      name={key}
                      value={form[key]}
                      onChange={updateField}
                      required={required}
                      maxLength={key === "photoUrl" ? 2048 : undefined}
                      placeholder={key === "photoUrl" ? "https://... or /images/..." : ""}
                    />
                  )}
                </label>
              ))}
            </div>
            <div className="admin-photo-upload">
              <label className="admin-field">
              <span>Upload student photo (JPG, PNG or WebP; max 2 MB)</span>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => {
                  const file = event.target.files?.[0] ?? null;
                  if (file && file.size > 2 * 1024 * 1024) {
                    setError("Student photo must be 2 MB or smaller.");
                    event.target.value = "";
                    setPhotoFile(null);
                    return;
                  }
                  setError("");
                  setPhotoFile(file);
                }}
              />
              </label>
              {photoPreviewUrl && (
              <img
                className="admin-photo-preview"
                src={photoPreviewUrl}
                alt="Student photo preview"
                onError={() => setPhotoPreviewUrl("")}
              />
              )}
            </div>
            <div className="admin-access-controls">
              <div className="admin-exam-heading">
                <div>
                  <strong>Portal document access</strong>
                  <span>Control which documents this student can view and download from their dashboard.</span>
                </div>
              </div>
              <div className="admin-access-toggles">
                {[
                  ["idCard", "ID Card"],
                  ["admitCard", "Admit Card"],
                  ["results", "Results / Marksheets"],
                ].map(([key, label]) => (
                  <label className="admin-toggle-pill" key={key}>
                    <input
                      type="checkbox"
                      checked={form.documentAccess?.[key] !== false}
                      onChange={() => toggleDocumentAccess(key)}
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="admin-exam-schedule">
              <div className="admin-exam-heading">
                <div>
                  <strong>Admit cards (Year / Semester wise exam schedule)</strong>
                  <span>Add year/semester-wise admit cards so students can download each admit card separately.</span>
                </div>
                <button type="button" className="admin-secondary-button" onClick={addAdmitCardEntry}>
                  <Plus size={14} /> Add year / semester admit card
                </button>
              </div>
              {form.admitCards.length === 0 ? (
                <p className="admin-exam-empty">No admit cards added yet. Click &ldquo;Add year / semester admit card&rdquo; to publish exam papers.</p>
              ) : (
                <div className="admin-result-semesters">
                  {form.admitCards.map((entry, cardIndex) => (
                    <div className="admin-result-semester-card" key={`admit-card-${cardIndex}`}>
                      <div className="admin-admit-card-header">
                        <label className="admin-field">
                          <span>Year</span>
                          <select
                            value={entry.year}
                            onChange={(event) => updateAdmitCardField(cardIndex, "year", event.target.value)}
                          >
                            <option value="">Select year</option>
                            {getYearSelectOptions(entry.year).map((option) => (
                              <option key={option} value={option}>{option}</option>
                            ))}
                          </select>
                        </label>
                        <label className="admin-field">
                          <span>Semester</span>
                          <select
                            value={entry.semester}
                            onChange={(event) => updateAdmitCardField(cardIndex, "semester", event.target.value)}
                          >
                            <option value="">Select semester</option>
                            {getSemesterSelectOptions(entry.semester).map((option) => (
                              <option key={option} value={option}>
                                {/^\d+$/.test(option) ? `Semester ${option}` : option}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="admin-field">
                          <span>Academic session</span>
                          <input
                            type="text"
                            value={entry.academicSession}
                            maxLength={40}
                            placeholder="e.g. 2018-2021"
                            onChange={(event) => updateAdmitCardField(cardIndex, "academicSession", event.target.value)}
                          />
                        </label>
                        <div className="admin-result-semester-actions">
                          <button
                            type="button"
                            className="admin-secondary-button"
                            onClick={() => addAdmitCardPaper(cardIndex)}
                          >
                            <Plus size={13} /> Add paper
                          </button>
                          <button
                            type="button"
                            className="admin-exam-remove"
                            aria-label={`Remove admit card ${cardIndex + 1}`}
                            onClick={() => removeAdmitCardEntry(cardIndex)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      {entry.papers.length === 0 ? (
                        <p className="admin-exam-empty">No exam papers in this admit card yet.</p>
                      ) : (
                        <div className="admin-exam-list">
                          {entry.papers.map((paper, paperIndex) => (
                            <div className="admin-exam-row" key={`admit-${cardIndex}-paper-${paperIndex}`}>
                              <label className="admin-field">
                                <span>Subject code</span>
                                <input
                                  type="text"
                                  value={paper.subjectCode}
                                  maxLength={32}
                                  onChange={(event) => updateAdmitCardPaper(cardIndex, paperIndex, "subjectCode", event.target.value)}
                                />
                              </label>
                              <label className="admin-field">
                                <span>Subject name *</span>
                                <input
                                  type="text"
                                  value={paper.subjectName}
                                  maxLength={120}
                                  required
                                  onChange={(event) => updateAdmitCardPaper(cardIndex, paperIndex, "subjectName", event.target.value)}
                                />
                              </label>
                              <label className="admin-field">
                                <span>Exam date *</span>
                                <input
                                  type="date"
                                  value={paper.examDate}
                                  required
                                  onChange={(event) => updateAdmitCardPaper(cardIndex, paperIndex, "examDate", event.target.value)}
                                />
                              </label>
                              <label className="admin-field">
                                <span>Timing *</span>
                                <input
                                  type="text"
                                  value={paper.timing}
                                  maxLength={60}
                                  placeholder="10:00 AM — 12:00 PM"
                                  required
                                  onChange={(event) => updateAdmitCardPaper(cardIndex, paperIndex, "timing", event.target.value)}
                                />
                              </label>
                              <button
                                type="button"
                                className="admin-exam-remove"
                                aria-label={`Remove paper ${paperIndex + 1}`}
                                onClick={() => removeAdmitCardPaper(cardIndex, paperIndex)}
                              >
                                <X size={15} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="admin-results-builder">
              <div className="admin-exam-heading">
                <div>
                  <strong>Results &amp; marksheets (Statement of Marks)</strong>
                  <span>Add each semester and its subject marks; totals update automatically on the student&apos;s marksheet.</span>
                </div>
                <button type="button" className="admin-secondary-button" onClick={addResultSemester}>
                  <Plus size={14} /> Add semester
                </button>
              </div>
              {form.results.length === 0 ? (
                <p className="admin-exam-empty">No semester results added yet. Click &ldquo;Add semester&rdquo; to publish marks.</p>
              ) : (
                <div className="admin-result-semesters">
                  {form.results.map((entry, semIndex) => {
                    const totals = computeSemesterTotals(entry.subjects);
                    return (
                      <div className="admin-result-semester-card" key={`result-sem-${semIndex}`}>
                        <div className="admin-result-semester-header admin-result-with-year">
                          <label className="admin-field">
                            <span>Year</span>
                            <select
                              value={entry.year || ""}
                              onChange={(event) => updateResultSemester(semIndex, "year", event.target.value)}
                            >
                              <option value="">Select year</option>
                              {getYearSelectOptions(entry.year).map((option) => (
                                <option key={option} value={option}>{option}</option>
                              ))}
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Semester *</span>
                            <select
                              value={entry.semester}
                              required
                              onChange={(event) => updateResultSemester(semIndex, "semester", event.target.value)}
                            >
                              <option value="">Select semester</option>
                              {getSemesterSelectOptions(entry.semester).map((option) => (
                                <option key={option} value={option}>
                                  {/^\d+$/.test(option) ? `Semester ${option}` : option}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="admin-field">
                            <span>Academic session</span>
                            <input
                              type="text"
                              value={entry.academicSession}
                              maxLength={40}
                              placeholder="e.g. 2018-2021"
                              onChange={(event) => updateResultSemester(semIndex, "academicSession", event.target.value)}
                            />
                          </label>
                          <div className="admin-result-semester-actions">
                            {(form.admitCards[0]?.papers?.length > 0 || form.examSchedule.length > 0) && (
                              <button
                                type="button"
                                className="admin-secondary-button"
                                onClick={() => copySubjectsFromExamSchedule(semIndex)}
                              >
                                <Copy size={13} /> Copy from admit card
                              </button>
                            )}
                            <button
                              type="button"
                              className="admin-secondary-button"
                              onClick={() => addResultSubject(semIndex)}
                            >
                              <Plus size={13} /> Add subject
                            </button>
                            <button
                              type="button"
                              className="admin-exam-remove"
                              aria-label={`Remove semester ${entry.semester || semIndex + 1}`}
                              onClick={() => removeResultSemester(semIndex)}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {entry.subjects.length === 0 ? (
                          <p className="admin-exam-empty">No subjects in this semester yet.</p>
                        ) : (
                          <div className="admin-marks-list">
                            {entry.subjects.map((subject, subIndex) => {
                              const th = subject.theoryObtained === "" || subject.theoryObtained === null ? null : Number(subject.theoryObtained);
                              const pr = subject.practicalObtained === "" || subject.practicalObtained === null ? null : Number(subject.practicalObtained);
                              const rowTotal =
                                th === null && pr === null
                                  ? "N/A"
                                  : (Number.isFinite(th) ? th : 0) + (Number.isFinite(pr) ? pr : 0);
                              return (
                                <div className="admin-marks-row" key={`sub-${semIndex}-${subIndex}`}>
                                  <label className="admin-field">
                                    <span>Code</span>
                                    <input
                                      type="text"
                                      value={subject.subjectCode}
                                      maxLength={32}
                                      placeholder="BCA101"
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "subjectCode", event.target.value)}
                                    />
                                  </label>
                                  <label className="admin-field">
                                    <span>Subject name *</span>
                                    <input
                                      type="text"
                                      value={subject.subjectName}
                                      maxLength={120}
                                      required
                                      placeholder="Computer Programming"
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "subjectName", event.target.value)}
                                    />
                                  </label>
                                  <label className="admin-field">
                                    <span>Th. Max</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="1000"
                                      step="any"
                                      value={subject.theoryMax}
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "theoryMax", event.target.value)}
                                    />
                                  </label>
                                  <label className="admin-field">
                                    <span>Th. Obt.</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="1000"
                                      step="any"
                                      value={subject.theoryObtained}
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "theoryObtained", event.target.value)}
                                    />
                                  </label>
                                  <label className="admin-field">
                                    <span>Pr. Max</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="1000"
                                      step="any"
                                      value={subject.practicalMax}
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "practicalMax", event.target.value)}
                                    />
                                  </label>
                                  <label className="admin-field">
                                    <span>Pr. Obt.</span>
                                    <input
                                      type="number"
                                      min="0"
                                      max="1000"
                                      step="any"
                                      value={subject.practicalObtained}
                                      onChange={(event) => updateResultSubject(semIndex, subIndex, "practicalObtained", event.target.value)}
                                    />
                                  </label>
                                  <div className="admin-marks-total" aria-label="Subject total">
                                    <span>Total</span>
                                    <strong>{rowTotal}</strong>
                                  </div>
                                  <button
                                    type="button"
                                    className="admin-exam-remove"
                                    aria-label={`Remove subject ${subIndex + 1}`}
                                    onClick={() => removeResultSubject(semIndex, subIndex)}
                                  >
                                    <X size={15} />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        <div className="admin-result-totals-bar">
                          <span>Theory: <strong>{totals.theoryObtained} / {totals.theoryMax}</strong></span>
                          <span>Practical: <strong>{totals.practicalObtained} / {totals.practicalMax}</strong></span>
                          <span className="admin-grand-total-pill">Grand Total: <strong>{totals.total}</strong></span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            <p className="admin-form-help">
              Initial password defaults to the student&apos;s birth year (YYYY) when Date of birth is provided; otherwise a random temporary password is generated. After sign-in, students can set a password of at least 4 characters.
            </p>
            <button className="admin-primary-button" type="submit" disabled={saving}>
              <Plus size={16} /> {saving ? "Saving..." : editingId ? "Save changes" : "Add student"}
            </button>
          </form>
        </section>

        <section className="admin-import-card" aria-labelledby="student-import-title">
          <div className="admin-card-heading">
            <div>
              <span className="admin-section-kicker">BULK IMPORT</span>
              <h2 id="student-import-title">Import an enrolled-student CSV</h2>
            </div>
          </div>
          <p>
            Required columns: <code>enrollmentNo, fullName, email, course, stream</code>. Optional columns:
            {" "}fatherName, motherName, rollNo, academicSession, year, semester, address, location, phone, dateOfBirth, gender, category, photoUrl.
            Exam schedules can be added after importing, from each student's edit form. Up to 100 rows per file; each student receives a unique temporary password.
          </p>
          <form className="admin-import-form" onSubmit={importStudents}>
            <label>
              <span>Student roster CSV</span>
              <input
                type="file"
                accept=".csv,text/csv"
                required
                onChange={(event) => setCsvFile(event.target.files?.[0] ?? null)}
              />
            </label>
            <button className="admin-primary-button" type="submit" disabled={!csvFile || importing}>
              {importing ? "Importing..." : "Import students"}
            </button>
          </form>
          {importErrors.length > 0 && (
            <ul className="admin-import-errors" role="alert">
              {importErrors.map((item) => <li key={`${item.row}-${item.message}`}>Row {item.row}: {item.message}</li>)}
            </ul>
          )}
        </section>

        <section className="admin-list-card" aria-labelledby="student-list-title">
          <div className="admin-card-heading">
            <div>
              <span className="admin-section-kicker">DATABASE RECORDS</span>
              <h2 id="student-list-title">Students</h2>
            </div>
            <form className="admin-search" onSubmit={submitSearch}>
              <Search size={16} aria-hidden="true" />
              <input
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                maxLength={100}
                placeholder="Search name, email or enrollment"
                aria-label="Search students"
              />
              <button type="submit">Search</button>
            </form>
          </div>

          {loading ? (
            <p className="admin-empty-state" role="status">Loading student records...</p>
          ) : students.length === 0 ? (
            <p className="admin-empty-state">No student records found. Add the first student above.</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-student-table">
                <thead>
                  <tr>
                    <th>Student</th>
                    <th>Enrollment</th>
                    <th>Course / Stream</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((student) => (
                    <tr key={student.id}>
                      <td>
                        <strong>{student.fullName}</strong>
                        <span>{student.email}</span>
                      </td>
                      <td>{student.enrollmentNo}</td>
                      <td>
                        <strong>{student.course}</strong>
                        <span>{student.stream}</span>
                      </td>
                      <td>
                        <span className={`admin-status-pill ${student.status}`}>
                          {student.status}
                        </span>
                        {student.passwordResetRequired && <span className="admin-reset-needed">Password change required</span>}
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button type="button" onClick={() => startEdit(student)}>Edit</button>
                          <button
                            type="button"
                            onClick={() => openResetPasswordModal(student)}
                            disabled={busyStudentId === student.id}
                          >
                            Reset password
                          </button>
                          <button
                            type="button"
                            onClick={() => changeStudentStatus(student)}
                            disabled={busyStudentId === student.id}
                          >
                            {busyStudentId === student.id
                              ? "Saving..."
                              : student.status === "active" ? "Suspend" : "Activate"}
                          </button>
                          <button
                            type="button"
                            className="admin-delete-button"
                            onClick={() => deleteStudent(student)}
                            disabled={busyStudentId === student.id}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="admin-pagination">
            <span>Page {page} of {pages}</span>
            <div>
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>
                Previous
              </button>
              <button type="button" disabled={page >= pages || loading} onClick={() => setPage((value) => value + 1)}>
                Next
              </button>
            </div>
          </div>
        </section>
      </div>

      {passwordModalStudent && (
        <div
          className="admin-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && busyStudentId !== passwordModalStudent.id) {
              closeResetPasswordModal();
            }
          }}
        >
          <section
            className="admin-password-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-reset-password-title"
          >
            <header>
              <div>
                <span className="admin-section-kicker">RESET PASSWORD</span>
                <h2 id="admin-reset-password-title">{passwordModalStudent.fullName}</h2>
                <p>{passwordModalStudent.enrollmentNo} · {passwordModalStudent.email}</p>
              </div>
              <button
                type="button"
                className="admin-modal-close"
                aria-label="Close reset password dialog"
                onClick={closeResetPasswordModal}
                disabled={busyStudentId === passwordModalStudent.id}
              >
                <X size={16} />
              </button>
            </header>

            <form onSubmit={submitResetPassword}>
              <label className="admin-field">
                <span>New password (minimum 4 digits / characters) *</span>
                <div className="admin-password-input-wrap">
                  <input
                    type={newPasswordVisible ? "text" : "password"}
                    value={newPasswordInput}
                    onChange={(event) => setNewPasswordInput(event.target.value)}
                    minLength={4}
                    maxLength={128}
                    placeholder="e.g. 2004 or 1234"
                    autoFocus
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    aria-label={newPasswordVisible ? "Hide password" : "Show password"}
                    onClick={() => setNewPasswordVisible((visible) => !visible)}
                  >
                    {newPasswordVisible ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>

              {passwordModalError && (
                <p className="admin-message admin-message-error" role="alert">{passwordModalError}</p>
              )}

              <div className="admin-modal-actions">
                <button
                  type="button"
                  className="admin-secondary-button"
                  onClick={closeResetPasswordModal}
                  disabled={busyStudentId === passwordModalStudent.id}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-primary-button"
                  disabled={busyStudentId === passwordModalStudent.id}
                >
                  <KeyRound size={15} />
                  {busyStudentId === passwordModalStudent.id ? "Saving..." : "Set password"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}

export default AdminDashboard;
