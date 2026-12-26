import { useEffect } from "react";
import {
  AlertTriangle,
  Globe2,
  Megaphone,
  PenTool,
  Scale,
  ShieldAlert,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";
import "./NoticePopup.css";

function NoticePopup({ onClose }) {
  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="notice-popup-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className="notice-popup-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-popup-title"
      >
        <header className="notice-popup-header">
          <span className="notice-popup-icon" aria-hidden="true">
            <Megaphone size={24} strokeWidth={2.2} />
          </span>
          <h2 id="notice-popup-title">IMPORTANT PUBLIC NOTICE</h2>
          <button
            type="button"
            className="notice-popup-close"
            aria-label="Close notice"
            onClick={onClose}
          >
            <X size={16} strokeWidth={2.5} />
          </button>
        </header>

        <div className="notice-popup-body">
          <p className="notice-popup-intro">
            Welcome to the online student &amp; admissions portal available at:
          </p>

          <a
            className="notice-popup-domain"
            href="https://sauni.in/"
            target="_blank"
            rel="noreferrer"
          >
            <Globe2 size={24} strokeWidth={1.9} aria-hidden="true" />
            <span>https://sauni.in/</span>
          </a>

          <div className="notice-popup-green-box">
            <span className="notice-popup-green-icon" aria-hidden="true">
              <ShieldCheck size={28} strokeWidth={2} />
            </span>
            <div>
              <strong>Portal Access &amp; Safety Check</strong>
              <span>
                Please confirm the address bar shows{" "}
                <a href="https://sauni.in/">https://sauni.in/</a> before signing in.
              </span>
            </div>
          </div>

          <p className="notice-popup-copy">
            Students and parents can access admission forms, student profiles,
            ID cards, year/semester-wise admit cards, and results/marksheets
            directly through this portal. Please follow these precautions:
          </p>

          <div className="notice-popup-red-box">
            <span className="notice-popup-red-emblem" aria-hidden="true">
              <ShieldAlert size={36} strokeWidth={1.8} />
            </span>
            <ul>
              <li>
                <XCircle size={17} strokeWidth={2.4} aria-hidden="true" />
                <span>Never share your login password with anyone</span>
              </li>
              <li>
                <XCircle size={17} strokeWidth={2.4} aria-hidden="true" />
                <span>Do not trust unverified links or unknown messages</span>
              </li>
            </ul>
          </div>

          <div className="notice-popup-yellow-box">
            <AlertTriangle size={28} strokeWidth={2} aria-hidden="true" />
            <p>
              Students and parents are strongly advised{" "}
              <strong>not to make payments or submit documents</strong> to
              unknown third-party accounts or unverified contacts.
            </p>
          </div>

          <div className="notice-popup-blue-box">
            <Scale size={28} strokeWidth={1.9} aria-hidden="true" />
            <p>
              Please verify your enrollment details, exam schedule, and
              downloaded marksheets carefully. Report any correction request
              to the support desk promptly.
            </p>
          </div>

          <div className="notice-popup-blue-box is-info">
            <span className="notice-popup-info-circle" aria-hidden="true">i</span>
            <p>
              For admissions, academics, examinations, and portal assistance,
              contact:{" "}
              <strong>
                <a href="mailto:info@sauni.in">info@sauni.in</a> |{" "}
                <a href="mailto:vc@sauni.in">vc@sauni.in</a> |{" "}
                <a href="tel:+918409280259">+91 8409280259</a>
              </strong>
            </p>
          </div>
        </div>

        <footer className="notice-popup-footer">
          <div className="notice-popup-footer-top">
            <div className="notice-popup-footer-sign">
              <span className="notice-popup-pen" aria-hidden="true">
                <PenTool size={20} strokeWidth={2} />
              </span>
              <div>
                <strong>Student Support Desk</strong>
                <span>sauni.in Portal</span>
                <span>Help &amp; Information</span>
              </div>
            </div>
            <svg
              className="notice-popup-building"
              viewBox="0 0 220 72"
              fill="none"
              aria-hidden="true"
            >
              <g stroke="rgba(168,196,232,0.34)" strokeWidth="1.2">
                <path d="M18 68V30L64 16L110 30V68" />
                <path d="M110 68V34L156 22L202 34V68" />
                <line x1="8" y1="68" x2="212" y2="68" />
                <line x1="28" y1="36" x2="100" y2="36" />
                <line x1="120" y1="40" x2="192" y2="40" />
                <path d="M36 68V42M50 68V42M64 68V42M78 68V42M92 68V42" />
                <path d="M128 68V46M142 68V46M156 68V46M170 68V46M184 68V46" />
                <rect x="57" y="48" width="14" height="20" />
                <rect x="149" y="50" width="14" height="18" />
              </g>
            </svg>
          </div>
          <button
            type="button"
            className="notice-popup-dismiss"
            onClick={onClose}
          >
            CLOSE NOTICE
          </button>
        </footer>
      </section>
    </div>
  );
}

export default NoticePopup;
