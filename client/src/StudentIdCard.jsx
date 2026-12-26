import { useCallback, useEffect, useRef, useState } from "react";
import { Globe2, Mail, MapPin, Printer, X } from "lucide-react";
import QRCode from "qrcode";
import { printElementOnly } from "./printDocument.js";
import "./StudentIdCard.css";

function getStudentValue(value, fallback = "Not provided") {
  if (value === null || value === undefined) return fallback;
  const text = String(value).trim();
  return text || fallback;
}

function StudentIdCard({ student, onClose }) {
  const cardRef = useRef(null);
  const [qrCode, setQrCode] = useState("");
  const [qrError, setQrError] = useState("");
  const studentName = getStudentValue(student.fullName, "Student");
  const studentPhoto = typeof student.photoUrl === "string" ? student.photoUrl.trim() : "";
  const initials = studentName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
  const details = [
    ["Enrollment No", student.enrollmentNo],
    ["Name", studentName],
    ["Father's Name", student.fatherName],
    ["Course", student.course],
    ["Stream", student.stream],
    ["Address", student.address],
  ];

  useEffect(() => {
    const payload = `SAU-ID:${getStudentValue(student.enrollmentNo, "NOT-PROVIDED")}`;
    QRCode.toDataURL(payload, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 240,
    }).then(
      (dataUrl) => {
        setQrCode(dataUrl);
        setQrError("");
      },
      (error) => {
        setQrCode("");
        setQrError(
          error instanceof Error
            ? `QR code could not be generated: ${error.message}`
            : "QR code could not be generated.",
        );
      },
    );
  }, [student.enrollmentNo]);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const handlePrint = useCallback(() => {
    const safeEnrollment = getStudentValue(student.enrollmentNo, "student").replace(/[^A-Za-z0-9_-]/g, "_");
    printElementOnly(cardRef.current, {
      title: `ID_Card_${safeEnrollment}`,
      pageSize: "86mm 54mm",
      pageMargin: "0",
      extraCss: `
        html, body { width: 86mm !important; height: 54mm !important; overflow: hidden !important; }
        .student-id-card {
          width: 86mm !important;
          height: 54mm !important;
          aspect-ratio: auto !important;
          margin: 0 !important;
          border: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          page: auto !important;
        }
      `,
    });
  }, [student.enrollmentNo]);

  return (
    <div
      className="student-id-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="student-id-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-id-dialog-title"
      >
        <div className="student-id-toolbar">
          <h2 id="student-id-dialog-title">Student ID Card</h2>
          <div>
            <button type="button" className="student-id-print" onClick={handlePrint}>
              <Printer size={15} />
              Print / Save PDF
            </button>
            <button type="button" className="student-id-close" aria-label="Close ID card" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        <article ref={cardRef} className="student-id-card" aria-label={`Student ID card for ${studentName}`}>
          <img className="student-id-watermark" src="/images/student-id-crest.png" alt="" aria-hidden="true" />
          <div className="student-id-accent" aria-hidden="true" />

          <header className="student-id-header">
            <img className="student-id-logo" src="/images/student-id-crest.png" alt="Saveetha Amaravati University crest" />
            <div className="student-id-university">
              <h3>SAVEETHA AMARAVATI<br />UNIVERSITY</h3>
              <p>Established Under Section 2 (f) of UGC Act, 1956</p>
            </div>
          </header>

          <div className="student-id-ribbon">STUDENT CARD</div>

          <div className="student-id-photo" aria-label={`Photo of ${studentName}`}>
            <span>{initials}</span>
            {studentPhoto && (
              <img src={studentPhoto} alt={`Photo of ${studentName}`} onError={(event) => event.currentTarget.remove()} />
            )}
          </div>

          <dl className="student-id-details">
            {details.map(([label, value]) => (
              <div className="student-id-row" key={label}>
                <dt>{label}</dt>
                <dd>{getStudentValue(value)}</dd>
              </div>
            ))}
          </dl>

          <div className="student-id-qr" aria-label="QR code for student enrollment number">
            {qrCode ? (
              <img src={qrCode} alt={`QR code for ${student.enrollmentNo || "student enrollment"}`} />
            ) : (
              <span role={qrError ? "alert" : undefined}>
                {qrError || "Generating QR code..."}
              </span>
            )}
          </div>

          <div className="student-id-signature">
            <div className="student-id-auth-marks" aria-hidden="true">
              {student.idCardSealUrl ? (
                <img
                  className="student-id-seal student-id-seal-img"
                  src={student.idCardSealUrl}
                  alt=""
                />
              ) : (
                <>
                  <svg className="student-id-seal" viewBox="0 0 120 120" width="64" height="64">
                    <defs>
                      <path id="sau-seal-top" d="M 18,60 A 42,42 0 1,1 102,60" />
                      <path id="sau-seal-bottom" d="M 102,60 A 42,42 0 1,1 18,60" />
                    </defs>
                    <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="3" />
                    <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" />
                    <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth="1.5" />
                    <text fontSize="7.4" fontWeight="700" fill="currentColor" letterSpacing="1.1">
                      <textPath href="#sau-seal-top" startOffset="50%" textAnchor="middle">
                        SAVEETHA AMARAVATI UNIV.
                      </textPath>
                    </text>
                    <text fontSize="6.8" fontWeight="700" fill="currentColor" letterSpacing="1.1">
                      <textPath href="#sau-seal-bottom" startOffset="50%" textAnchor="middle">
                        VIJAYAWADA • AP
                      </textPath>
                    </text>
                    <text x="60" y="57" textAnchor="middle" fontSize="9.5" fontWeight="800" fill="currentColor">SAU</text>
                    <text x="60" y="68" textAnchor="middle" fontSize="6.5" fontWeight="700" fill="currentColor">ESTD. 2017</text>
                    <line x1="40" y1="73" x2="80" y2="73" stroke="currentColor" strokeWidth="1" />
                    <text x="60" y="81" textAnchor="middle" fontSize="5.4" fontWeight="700" fill="currentColor">VERIFIED</text>
                  </svg>
                  <svg className="student-id-sign-svg" viewBox="0 0 180 54" width="120" height="36">
                    <path
                      d="M12 38 C22 14, 34 10, 32 30 C30 44, 42 36, 49 22 C54 12, 60 12, 58 28 C57 38, 65 38, 74 26 C79 19, 86 20, 84 30 C83 36, 92 34, 102 24 C109 17, 118 22, 116 30 C115 36, 128 31, 144 24 C153 20, 162 20, 168 18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M20 44 C64 41, 120 39, 164 42"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </>
              )}
            </div>
            <span aria-hidden="true" />
            <p>Sign. of Authorized Signatory</p>
          </div>

          <footer className="student-id-footer">
            <span><MapPin size={19} fill="currentColor" /> Vaishnavi Complex, Vijayawada, 520008</span>
            <span className="student-id-footer-contact">
              <span className="student-id-footer-item"><Mail size={16} /> info@sauni.in</span>
              <span className="student-id-footer-item"><Globe2 size={16} /> www.sauni.in</span>
            </span>
          </footer>
        </article>
      </section>
    </div>
  );
}

export default StudentIdCard;
