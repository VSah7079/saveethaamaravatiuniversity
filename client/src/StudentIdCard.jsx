import { useCallback, useEffect, useRef, useState } from "react";
import { Globe2, MapPin, Printer, X } from "lucide-react";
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
            <span aria-hidden="true" />
            <p>Sign. of Authorized Signatory</p>
          </div>

          <footer className="student-id-footer">
            <span><MapPin size={19} fill="currentColor" /> Vaishnavi Complex, Vijayawada, 520008</span>
            <span><Globe2 size={18} /> www.saveethaamaravatiuniversity.ac.in</span>
          </footer>
        </article>
      </section>
    </div>
  );
}

export default StudentIdCard;
