import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { printElementOnly } from "./printDocument.js";
import "./StudentResults.css";

function getStudentValue(value, fallback = "Not provided") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function formatSemesterOrdinal(rawSemester) {
  const text = getStudentValue(rawSemester, "1");
  const match = text.match(/(\d+)/);
  if (!match) return `${text.toUpperCase()} SEMESTER`;
  const num = Number.parseInt(match[1], 10);
  const mod100 = num % 100;
  let suffix = "th";
  if (mod100 < 11 || mod100 > 13) {
    if (num % 10 === 1) suffix = "st";
    else if (num % 10 === 2) suffix = "nd";
    else if (num % 10 === 3) suffix = "rd";
  }
  return `${num}${suffix} SEMESTER`;
}

function extractSemesterNumber(rawSemester) {
  const match = String(rawSemester || "").match(/(\d+)/);
  return match ? Number.parseInt(match[1], 10) : null;
}

function formatCourseDisplay(course, stream) {
  const courseText = getStudentValue(course, "Not provided");
  const streamText = stream === null || stream === undefined ? "" : String(stream).trim();
  if (!streamText) return courseText;
  if (courseText.toLowerCase().includes(streamText.toLowerCase())) return courseText;
  const formattedStream = streamText.charAt(0).toUpperCase() + streamText.slice(1).toLowerCase();
  return `${courseText} (${formattedStream})`;
}

function toNumeric(value) {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function buildSemesterEntries(student) {
  const sessionLabel = getStudentValue(student.academicSession, "Not provided");

  if (Array.isArray(student.results) && student.results.length > 0) {
    return student.results.map((entry, index) => {
      const semText = getStudentValue(entry.semester, String(index + 1));
      const semNumber = extractSemesterNumber(semText);
      return {
        id: `result-${entry.year || ""}-${semText}-${index}`,
        label: semNumber ? `Semester ${semNumber}` : semText,
        year: entry.year ? String(entry.year).trim() : "",
        semesterValue: semText,
        session: getStudentValue(entry.academicSession, sessionLabel),
        subjects: Array.isArray(entry.subjects) ? entry.subjects : [],
        hasPublishedMarks: Array.isArray(entry.subjects) && entry.subjects.length > 0,
      };
    });
  }

  const currentSemNumber = extractSemesterNumber(student.semester);
  const examPapers = Array.isArray(student.examSchedule) ? student.examSchedule : [];
  if (currentSemNumber && currentSemNumber >= 1 && currentSemNumber <= 12) {
    return Array.from({ length: currentSemNumber }, (_, idx) => {
      const semNum = currentSemNumber - idx;
      const isCurrent = semNum === currentSemNumber;
      const subjects = isCurrent && examPapers.length > 0
        ? examPapers.map((paper) => ({
            subjectCode: paper.subjectCode || "",
            subjectName: paper.subjectName || "",
            theoryMax: null,
            theoryObtained: null,
            practicalMax: null,
            practicalObtained: null,
          }))
        : [];
      return {
        id: `sem-${semNum}`,
        label: `Semester ${semNum}`,
        semesterValue: String(semNum),
        session: sessionLabel,
        subjects,
        hasPublishedMarks: false,
      };
    });
  }

  const fallbackSem = getStudentValue(student.semester, "1");
  return [
    {
      id: "sem-current",
      label: `Semester ${fallbackSem}`,
      semesterValue: fallbackSem,
      session: sessionLabel,
      subjects: examPapers.map((paper) => ({
        subjectCode: paper.subjectCode || "",
        subjectName: paper.subjectName || "",
        theoryMax: null,
        theoryObtained: null,
        practicalMax: null,
        practicalObtained: null,
      })),
      hasPublishedMarks: false,
    },
  ];
}

function StudentMarksheet({ student, semesterEntry, onBack }) {
  const pageRef = useRef(null);
  const subjects = Array.isArray(semesterEntry.subjects) ? semesterEntry.subjects : [];

  const rows = useMemo(() => {
    return subjects.map((subject, index) => {
      const theoryMax = toNumeric(subject.theoryMax);
      const theoryObtained = toNumeric(subject.theoryObtained);
      const practicalMax = toNumeric(subject.practicalMax);
      const practicalObtained = toNumeric(subject.practicalObtained);
      const rowTotal =
        theoryObtained !== null || practicalObtained !== null
          ? (theoryObtained ?? 0) + (practicalObtained ?? 0)
          : toNumeric(subject.total);

      return {
        key: `${subject.subjectCode || "sub"}-${index}`,
        code: getStudentValue(subject.subjectCode, "—"),
        name: getStudentValue(subject.subjectName, "Not provided"),
        theoryMax: theoryMax ?? subject.theoryMax ?? "N/A",
        theoryObtained: theoryObtained ?? subject.theoryObtained ?? "N/A",
        practicalMax: practicalMax ?? subject.practicalMax ?? "N/A",
        practicalObtained: practicalObtained ?? subject.practicalObtained ?? "N/A",
        total: rowTotal ?? subject.total ?? "N/A",
        theoryMaxNum: theoryMax,
        theoryObtainedNum: theoryObtained,
        practicalMaxNum: practicalMax,
        practicalObtainedNum: practicalObtained,
        totalNum: rowTotal,
      };
    });
  }, [subjects]);

  const totals = useMemo(() => {
    const sum = (field) => {
      const values = rows.map((row) => row[field]).filter((value) => value !== null);
      if (values.length === 0) return "N/A";
      return values.reduce((acc, value) => acc + value, 0);
    };
    return {
      theoryMax: sum("theoryMaxNum"),
      theoryObtained: sum("theoryObtainedNum"),
      practicalMax: sum("practicalMaxNum"),
      practicalObtained: sum("practicalObtainedNum"),
      total: sum("totalNum"),
    };
  }, [rows]);

  const handlePrint = useCallback(() => {
    const safeEnrollment = getStudentValue(student.enrollmentNo, "student").replace(/[^A-Za-z0-9_-]/g, "_");
    const safeSem = getStudentValue(semesterEntry.label, "result").replace(/[^A-Za-z0-9_-]/g, "_");
    printElementOnly(pageRef.current, {
      title: `Marksheet_${safeEnrollment}_${safeSem}`,
      pageSize: "A4 portrait",
      pageMargin: "0",
      extraCss: `
        body { width: 210mm !important; }
        .marksheet-page {
          width: 210mm !important;
          min-height: 296mm !important;
          margin: 0 !important;
          padding: 9mm 11mm 10mm !important;
          border: 0 !important;
          box-shadow: none !important;
          display: flex !important;
          flex-direction: column !important;
          page: auto !important;
        }
        .marksheet-university-wrap {
          margin: 0 0 14px !important;
          line-height: 0 !important;
        }
        .marksheet-title-img {
          display: block !important;
          width: 100% !important;
          max-width: 100% !important;
          height: auto !important;
          margin: 0 auto !important;
        }
        .marksheet-watermark {
          top: 82px !important;
          width: 410px !important;
          opacity: 0.25 !important;
        }
        .marksheet-grand-score {
          color: #1d35d8 !important;
        }
      `,
    });
  }, [semesterEntry.label, student.enrollmentNo]);

  useEffect(() => {
    const previousTitle = document.title;
    return () => {
      document.title = previousTitle;
    };
  }, []);

  const courseDisplay = formatCourseDisplay(student.course, student.stream);

  return (
    <div className="marksheet-view">
      <div className="marksheet-toolbar">
        <button type="button" className="marksheet-btn marksheet-btn-back" onClick={onBack}>
          <ArrowLeft size={15} />
          Back to Academic Records
        </button>
        <div className="marksheet-toolbar-actions">
          <button type="button" className="marksheet-btn marksheet-btn-print" onClick={handlePrint}>
            <Printer size={15} />
            Print Marksheet
          </button>
          <button type="button" className="marksheet-btn marksheet-btn-pdf" onClick={handlePrint}>
            <Download size={15} />
            Download PDF
          </button>
        </div>
      </div>

      <article
        ref={pageRef}
        className="marksheet-page"
        aria-label={`Statement of Marks for ${getStudentValue(student.fullName, "student")} - ${semesterEntry.label}`}
      >
        <header className="marksheet-header">
          <img
            src="/university-logo.png"
            alt="Saveetha Amaravati University crest"
            className="marksheet-logo"
          />
          <h1 className="marksheet-university-wrap">
            <img
              src="/images/marksheet-title.png"
              alt="Saveetha Amaravati University — Established under section 2(F) of UGC Act 1956"
              className="marksheet-title-img"
            />
          </h1>
        </header>

        <section className="marksheet-meta" aria-label="Student details">
          <div className="marksheet-enrollment-row">
            <span>Enrollment No. :-</span>
            <strong>{getStudentValue(student.enrollmentNo)}</strong>
          </div>

          <div className="marksheet-meta-columns">
            <dl className="marksheet-details">
              <div>
                <dt>ROLL NO.</dt>
                <dd className="marksheet-colon">:</dd>
                <dd>{getStudentValue(student.rollNo)}</dd>
              </div>
              <div>
                <dt>STUDENT NAME</dt>
                <dd className="marksheet-colon">:</dd>
                <dd><strong>{getStudentValue(student.fullName).toUpperCase()}</strong></dd>
              </div>
              <div>
                <dt>FATHER&apos;S NAME</dt>
                <dd className="marksheet-colon">:</dd>
                <dd>{getStudentValue(student.fatherName).toUpperCase()}</dd>
              </div>
              <div>
                <dt>MOTHER&apos;S NAME</dt>
                <dd className="marksheet-colon">:</dd>
                <dd>{getStudentValue(student.motherName).toUpperCase()}</dd>
              </div>
              <div>
                <dt>COURSE</dt>
                <dd className="marksheet-colon">:</dd>
                <dd><strong>{courseDisplay}</strong></dd>
              </div>
            </dl>

            <div className="marksheet-semester-meta">
              <span>YEAR / SEMESTER</span>
              <span className="marksheet-semester-colon">:</span>
              <strong>
                {semesterEntry.year
                  ? `${semesterEntry.year.toUpperCase()} / ${formatSemesterOrdinal(semesterEntry.semesterValue)}`
                  : formatSemesterOrdinal(semesterEntry.semesterValue)}
              </strong>
            </div>
          </div>
        </section>

        <section className="marksheet-marks" aria-labelledby="marksheet-heading">
          <h2 id="marksheet-heading">Statement of Marks</h2>

          <div className="marksheet-table-wrap">
            <img
              src="/university-logo.png"
              alt=""
              aria-hidden="true"
              className="marksheet-watermark"
            />
            <table className="marksheet-table">
              <colgroup>
                <col className="col-code" />
                <col className="col-subject" />
                <col className="col-mark" />
                <col className="col-mark" />
                <col className="col-mark" />
                <col className="col-mark" />
                <col className="col-mark" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" rowSpan={2}>Code</th>
                  <th scope="col" rowSpan={2}>Subject Name</th>
                  <th scope="colgroup" colSpan={2}>Theory</th>
                  <th scope="colgroup" colSpan={2}>Practical</th>
                  <th scope="col" rowSpan={2}>Total</th>
                </tr>
                <tr>
                  <th scope="col">Max<br />Marks</th>
                  <th scope="col">Obtain<br />Marks</th>
                  <th scope="col">Max Pr</th>
                  <th scope="col">Obtain<br />Marks</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((row) => (
                    <tr key={row.key}>
                      <td className="marksheet-cell-center">{row.code}</td>
                      <td className="marksheet-cell-subject">{row.name}</td>
                      <td className="marksheet-cell-center">{row.theoryMax}</td>
                      <td className="marksheet-cell-center">{row.theoryObtained}</td>
                      <td className="marksheet-cell-center">{row.practicalMax}</td>
                      <td className="marksheet-cell-center">{row.practicalObtained}</td>
                      <td className="marksheet-cell-center marksheet-cell-bold">{row.total}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="marksheet-empty-row">
                      Marks have not been published for this semester yet.
                    </td>
                  </tr>
                )}
              </tbody>
              <tfoot>
                <tr className="marksheet-grand-total">
                  <td colSpan={2}>GRAND TOTAL</td>
                  <td className="marksheet-cell-center">{totals.theoryMax}</td>
                  <td className="marksheet-cell-center">{totals.theoryObtained}</td>
                  <td className="marksheet-cell-center">{totals.practicalMax}</td>
                  <td className="marksheet-cell-center">{totals.practicalObtained}</td>
                  <td className="marksheet-cell-center marksheet-grand-score">{totals.total}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </section>

        <footer className="marksheet-note">
          <h3>NOTE:</h3>
          <ul>
            <li>N/A : Not Available</li>
            <li>ESE : End Semester Exam</li>
            <li>IA : Internal Assessment</li>
            <li>AB : Absent</li>
            <li>NA : Not Applicable</li>
            <li>CA : Cancellation of Assessment</li>
            <li>UMC : UnFair Mean Case</li>
            <li>* : Passed Under Regulation(UR)</li>
            <li>University does not own for the errors or omissions, if any, in the statement.</li>
          </ul>
        </footer>
      </article>
    </div>
  );
}

function StudentResults({ student }) {
  const semesters = useMemo(() => buildSemesterEntries(student), [student]);
  const [selectedSemesterId, setSelectedSemesterId] = useState(null);

  const selectedSemester = useMemo(
    () => semesters.find((item) => item.id === selectedSemesterId) || null,
    [selectedSemesterId, semesters],
  );

  if (selectedSemester) {
    return (
      <StudentMarksheet
        student={student}
        semesterEntry={selectedSemester}
        onBack={() => setSelectedSemesterId(null)}
      />
    );
  }

  return (
    <section className="student-results-card" aria-labelledby="student-academic-records-title">
      <header className="student-results-header">
        <h1 id="student-academic-records-title">Academic Records</h1>
      </header>

      <div className="student-results-list">
        {semesters.map((entry) => (
          <article className="student-result-row" key={entry.id}>
            <div className="student-result-meta">
              <h2>{entry.year ? `${entry.year} — ${entry.label}` : entry.label}</h2>
              <p>Session: {entry.session}</p>
            </div>
            <button
              type="button"
              className="student-result-download"
              onClick={() => setSelectedSemesterId(entry.id)}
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

export default StudentResults;
