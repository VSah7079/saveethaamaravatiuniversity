import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download } from "lucide-react";
import { printElementOnly } from "./printDocument.js";
import "./StudentAdmitCard.css";

function getStudentValue(value, fallback = "Not provided") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function formatExamDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return getStudentValue(value);
  const date = new Date(`${value}T00:00:00.000Z`);
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function buildAdmitCardEntries(student) {
  const defaultSession = getStudentValue(student.academicSession, "Not provided");
  const defaultYear = String(student.year || "").trim();
  const defaultSemester = String(student.semester || "").trim();

  if (Array.isArray(student.admitCards) && student.admitCards.length > 0) {
    return student.admitCards.map((entry, index) => {
      const year = String(entry.year || "").trim();
      const semester = String(entry.semester || "").trim();
      const labelParts = [];
      if (year) labelParts.push(year);
      if (semester) labelParts.push(/^\d+$/.test(semester) ? `Semester ${semester}` : semester);
      return {
        id: `admit-${index}`,
        label: labelParts.join(" — ") || `Admit Card ${index + 1}`,
        year,
        semester,
        academicSession: getStudentValue(entry.academicSession, defaultSession),
        papers: Array.isArray(entry.papers) ? entry.papers : [],
      };
    });
  }

  return [
    {
      id: "admit-default",
      label: [
        defaultYear,
        defaultSemester ? (/^\d+$/.test(defaultSemester) ? `Semester ${defaultSemester}` : defaultSemester) : "",
      ].filter(Boolean).join(" — ") || "Current Admit Card",
      year: defaultYear,
      semester: defaultSemester,
      academicSession: defaultSession,
      papers: Array.isArray(student.examSchedule) ? student.examSchedule : [],
    },
  ];
}

function AdmitCardSheet({ student, entry, onBack }) {
  const pageRef = useRef(null);
  const papers = Array.isArray(entry.papers) ? entry.papers : [];
  const details = [
    ["ENROLLMENT NO", student.enrollmentNo],
    ["ROLL NO", student.rollNo],
    ["CANDIDATE NAME", student.fullName],
    ["CONTACT", student.phone],
    ["FATHER'S NAME", student.fatherName],
    ["STREAM", student.stream],
    ["MOTHER'S NAME", student.motherName],
  ];

  const handlePrint = useCallback(() => {
    const safeEnrollment = getStudentValue(student.enrollmentNo, "student").replace(/[^A-Za-z0-9_-]/g, "_");
    const safeLabel = getStudentValue(entry.label, "admit").replace(/[^A-Za-z0-9_-]/g, "_");
    printElementOnly(pageRef.current, {
      title: `Admit_Card_${safeEnrollment}_${safeLabel}`,
      pageSize: "A4 portrait",
      pageMargin: "0",
      extraCss: `
        body { width: 210mm !important; }
        .student-admit-page {
          width: 210mm !important;
          min-height: 296mm !important;
          margin: 0 !important;
          padding: 15mm 13mm 14mm !important;
          border: 5px double #111 !important;
          box-shadow: none !important;
          display: flex !important;
          flex-direction: column !important;
          page: auto !important;
        }
        .student-admit-signatures {
          margin-top: auto !important;
          padding-top: 24mm !important;
        }
      `,
    });
  }, [entry.label, student.enrollmentNo]);

  useEffect(() => {
    const previousTitle = document.title;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const sessionMeta = [`Session: ${getStudentValue(entry.academicSession)}`];
  if (entry.year) sessionMeta.push(entry.year);
  if (entry.semester) sessionMeta.push(`semester ${entry.semester}`);

  return (
    <div className="student-admit-view">
      <div className="student-admit-toolbar">
        {onBack && (
          <button
            type="button"
            className="student-admit-btn student-admit-btn-back"
            onClick={onBack}
          >
            <ArrowLeft size={14} />
            Back
          </button>
        )}
        <div className="student-admit-toolbar-actions">
          <button
            type="button"
            className="student-admit-btn student-admit-btn-print"
            onClick={handlePrint}
          >
            Print Card
          </button>
          <button
            type="button"
            className="student-admit-btn student-admit-btn-pdf"
            onClick={handlePrint}
          >
            Download PDF
          </button>
        </div>
      </div>

      <article
        ref={pageRef}
        className="student-admit-page"
        aria-label={`Admit card for ${getStudentValue(student.fullName, "student")}`}
      >
        <header className="student-admit-header">
          <h1>SAVEETHA AMARAVATI UNIVERSITY</h1>
          <h2>ADMIT CARD</h2>
          <p>{sessionMeta.join(" | ")}</p>
        </header>

        <section className="student-admit-details" aria-label="Candidate details">
          {details.map(([label, value]) => (
            <div className="student-admit-detail" key={label}>
              <span>{label}</span>
              <strong>{getStudentValue(value)}</strong>
            </div>
          ))}
        </section>

        <section className="student-admit-schedule" aria-labelledby="student-admit-schedule-title">
          <h3 id="student-admit-schedule-title">PAPER NAMES &amp; SCHEDULE</h3>
          <table>
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Subject Code &amp; Name</th>
                <th scope="col">Exam Date</th>
                <th scope="col">Timing</th>
              </tr>
            </thead>
            <tbody>
              {papers.length > 0 ? papers.map((paper, index) => (
                <tr key={`${paper.subjectCode}-${paper.examDate}-${index}`}>
                  <td>{index + 1}</td>
                  <td>
                    {paper.subjectCode && (
                      <span className="student-admit-subject-code">[{paper.subjectCode}]</span>
                    )}
                    <strong>{paper.subjectName}</strong>
                  </td>
                  <td>{formatExamDate(paper.examDate)}</td>
                  <td>{paper.timing}</td>
                </tr>
              )) : (
                <tr>
                  <td colSpan="4" className="student-admit-empty-schedule">
                    Exam schedule has not been published. Please contact the examination office.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </section>

        <footer className="student-admit-signatures">
          <div className="student-admit-signature-box">
            <span className="student-admit-signature-line" />
            <strong>CANDIDATE&apos;S SIGNATURE</strong>
          </div>
          <div className="student-admit-signature-box">
            <em>University Seal</em>
            <span className="student-admit-signature-line" />
            <strong>CONTROLLER OF EXAMINATION</strong>
          </div>
        </footer>
      </article>
    </div>
  );
}

function StudentAdmitCard({ student }) {
  const entries = useMemo(() => buildAdmitCardEntries(student), [student]);
  const [selectedId, setSelectedId] = useState(null);

  if (entries.length === 1) {
    return <AdmitCardSheet student={student} entry={entries[0]} />;
  }

  const selectedEntry = entries.find((item) => item.id === selectedId) || null;
  if (selectedEntry) {
    return (
      <AdmitCardSheet
        student={student}
        entry={selectedEntry}
        onBack={() => setSelectedId(null)}
      />
    );
  }

  return (
    <section className="student-admit-list-card" aria-labelledby="student-admit-list-title">
      <header className="student-admit-list-header">
        <h1 id="student-admit-list-title">Admit Cards</h1>
      </header>
      <div className="student-admit-list">
        {entries.map((entry) => (
          <article className="student-admit-list-row" key={entry.id}>
            <div>
              <h2>{entry.label}</h2>
              <p>Session: {entry.academicSession}</p>
            </div>
            <button
              type="button"
              className="student-admit-list-btn"
              onClick={() => setSelectedId(entry.id)}
            >
              <Download size={14} strokeWidth={2.5} aria-hidden="true" />
              Download PDF
            </button>
          </article>
        ))}
      </div>
    </section>
  );
}

export default StudentAdmitCard;
