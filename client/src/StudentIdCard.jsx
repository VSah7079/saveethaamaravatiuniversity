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
      pageSize: "A4 portrait",
      pageMargin: "0",
      extraCss: `
        html, body {
          width: 100% !important;
          height: 145mm !important;
          margin: 0 !important;
          padding: 0 !important;
          background: #fff !important;
          overflow: visible !important;
        }
        body.sau-print-body {
          position: relative !important;
          display: block !important;
        }
        .student-id-card {
          container-type: normal !important;
          position: absolute !important;
          top: 20mm !important;
          left: 50% !important;
          width: 960px !important;
          height: 600px !important;
          min-width: 960px !important;
          min-height: 600px !important;
          max-width: none !important;
          aspect-ratio: auto !important;
          margin: 0 !important;
          border: 1px solid #d9dfe8 !important;
          border-radius: 18px !important;
          box-shadow: 0 8px 24px rgba(17, 29, 48, 0.14) !important;
          background: #fff !important;
          overflow: hidden !important;
          transform: translateX(-50%) scale(0.71) !important;
          transform-origin: top center !important;
          page: auto !important;
        }
        .student-id-header {
          gap: 13px !important;
        }
        .student-id-header-left {
          border-top-left-radius: 25px !important;
        }
        .student-id-header-main {
          gap: 15px !important;
          padding: 0 22px 10px 7px !important;
          border-radius: 13px 0 32px 32px !important;
        }
        .student-id-crest-panel {
          height: 87% !important;
          overflow: hidden !important;
          padding: 6px 11px 8px !important;
          border-radius: 0 0 50% 50% / 0 0 36% 36% !important;
        }
        .student-id-logo {
          width: 100% !important;
          height: 100% !important;
          transform: none !important;
        }
        .student-id-university h3 {
          color: #f0be3e !important;
          font-family: "Old English Text MT", "UnifrakturMaguntia", "UnifrakturCook", Georgia, serif !important;
          font-size: 35px !important;
          font-weight: 400 !important;
          font-synthesis: none !important;
          letter-spacing: 0.3px !important;
          line-height: 1.06 !important;
          margin: 0 0 6px !important;
        }
        .student-id-title-line::after {
          height: 2px !important;
          top: 46% !important;
          background: #f0be3e !important;
        }
        .student-id-university p { font-size: 14px !important; }
        .student-id-ribbon { font-size: 29px !important; }
        .student-id-photo { font-size: 23px !important; }
        .student-id-row { gap: 42px !important; }
        .student-id-row dt { font-size: 25px !important; }
        .student-id-row dd { font-size: 19.5px !important; line-height: 1.38 !important; }
        .student-id-signature p { font-size: 19px !important; white-space: nowrap !important; }
        .student-id-auth-marks { height: 110px !important; margin-bottom: -14px !important; }
        .student-id-seal { width: 109px !important; height: 109px !important; bottom: -8px !important; }
        .student-id-seal-img { width: 120px !important; height: 120px !important; bottom: -6px !important; mix-blend-mode: multiply !important; filter: contrast(1.08) brightness(1.06) !important; object-fit: contain !important; }
        .student-id-sign-svg { width: 182px !important; height: 56px !important; margin-bottom: 2px !important; }
        .student-id-footer > span { font-size: 14px !important; gap: 9px !important; }
        .student-id-footer-contact { gap: 12px !important; }
        .student-id-footer-item { gap: 5px !important; }
        .student-id-footer span svg { width: 19px !important; height: 19px !important; }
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
          <img className="student-id-watermark" src="/images/student-id-crest.png?v=2" alt="" aria-hidden="true" />
          <div className="student-id-accent" aria-hidden="true" />

          <header className="student-id-header">
            <div className="student-id-header-left" aria-hidden="true" />
            <div className="student-id-header-main">
              <div className="student-id-crest-panel">
                <img className="student-id-logo" src="/images/student-id-crest.png?v=2" alt="Saveetha Amaravati University crest" />
              </div>
              <div className="student-id-university">
                <h3>
                  <span className="student-id-title-line">SAVEETHA AMARAVATI</span>
                  <span className="student-id-title-line">UNIVERSITY</span>
                </h3>
                <p>Established Under Section 2 (f) of UGC Act, 1956</p>
              </div>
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
