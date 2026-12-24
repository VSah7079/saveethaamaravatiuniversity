import { useCallback, useEffect, useRef } from "react";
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

function StudentAdmitCard({ student }) {
  const pageRef = useRef(null);
  const papers = Array.isArray(student.examSchedule) ? student.examSchedule : [];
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
    printElementOnly(pageRef.current, {
      title: `Admit_Card_${safeEnrollment}`,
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
  }, [student.enrollmentNo]);

  useEffect(() => {
    return () => {
      document.title = "Student Dashboard | Saveetha Amaravati University";
    };
  }, []);

  return (
    <div className="student-admit-view">
      <div className="student-admit-toolbar">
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

      <article
        ref={pageRef}
        className="student-admit-page"
        aria-label={`Admit card for ${getStudentValue(student.fullName, "student")}`}
      >
        <header className="student-admit-header">
          <h1>SAVEETHA AMARAVATI UNIVERSITY</h1>
          <h2>ADMIT CARD</h2>
          <p>
            Session: {getStudentValue(student.academicSession)}
            {" | "}semester {getStudentValue(student.semester)}
          </p>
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

export default StudentAdmitCard;
