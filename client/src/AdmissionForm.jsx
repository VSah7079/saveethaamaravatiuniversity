import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  GraduationCap,
  MapPin,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import "./AdmissionForm.css";

const qualificationRows = [
  "Secondary",
  "Sr. Secondary",
  "Graduation",
  "Post Graduation",
  "Other",
];

const faculties = [
  "Engineering & Technology",
  "Computer Science & Technology",
  "Commerce & Management",
  "Legal Studies",
  "Agriculture",
  "Paramedical Sciences",
];

const courses = ["B.Tech", "M.Tech", "B.Sc", "MBA", "Computer Science", "Law", "Other"];

const steps = [
  { title: "Personal", icon: UserRound },
  { title: "Communication", icon: MapPin },
  { title: "Qualification", icon: GraduationCap },
  { title: "Program", icon: BookOpen },
];

const detailTitles = [
  "Personal Details",
  "Communication Details",
  "Previous Qualification Details",
  "Programme Details",
];

const initialApplication = {
  candidateName: "",
  fatherName: "",
  motherName: "",
  dateOfBirth: "",
  gender: "",
  category: "",
  idProofType: "",
  idProofNumber: "",
  employmentStatus: "",
  contactNumber: "",
  email: "",
  fatherContact: "",
  motherContact: "",
  country: "India",
  nationality: "",
  state: "",
  city: "",
  address: "",
  pincode: "",
  qualifications: qualificationRows.map((examination) => ({
    examination,
    year: "",
    boardUniversity: "",
    percentageCgpa: "",
  })),
  courseType: "",
  faculty: "",
  course: "",
  stream: "",
  streamFee: "",
  year: "2026",
  monthSession: "",
  session: "",
  studyMode: "",
  hostelFacility: "",
  duration: "",
};

const imageTypes = ["image/jpeg", "image/png", "image/webp"];
const documentTypes = [...imageTypes, "application/pdf"];
const maxFileSize = 2 * 1024 * 1024;

function AdmissionForm({ onClose }) {
  const [step, setStep] = useState(0);
  const [application, setApplication] = useState(initialApplication);
  const [files, setFiles] = useState({
    photo: null,
    idProof: null,
    qualifications: qualificationRows.map(() => null),
  });
  const [status, setStatus] = useState("idle");
  const [message, setMessage] = useState("");
  const formRef = useRef(null);
  const dialogRef = useRef(null);

  useEffect(() => {
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus({ preventScroll: true });

    function handleKeyDown(event) {
      if (event.key === "Escape") onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [onClose]);

  useEffect(() => {
    dialogRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  function updateApplication(event) {
    const { name, value, checked, type } = event.target;
    setApplication((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
    setStatus("idle");
    setMessage("");
  }

  function updateQualification(index, field, value) {
    setApplication((current) => ({
      ...current,
      qualifications: current.qualifications.map((qualification, itemIndex) =>
        itemIndex === index
          ? { ...qualification, [field]: value }
          : qualification,
      ),
    }));
    setStatus("idle");
    setMessage("");
  }

  function selectFile(event, field, index) {
    const selected = event.target.files?.[0] ?? null;
    setMessage("");
    const acceptedTypes = field === "photo" ? imageTypes : documentTypes;
    const clearFile = () => {
      setStatus("idle");
      if (field === "qualifications") {
        setFiles((current) => ({
          ...current,
          qualifications: current.qualifications.map((file, itemIndex) =>
            itemIndex === index ? null : file,
          ),
        }));
      } else {
        setFiles((current) => ({ ...current, [field]: null }));
      }
    };

    if (selected && !acceptedTypes.includes(selected.type)) {
      clearFile();
      setMessage(field === "photo"
        ? "Choose a JPG, PNG, or WebP photo."
        : "Choose a PDF, JPG, PNG, or WebP document.");
      event.target.value = "";
      return;
    }
    if (selected && selected.size > maxFileSize) {
      clearFile();
      setMessage("Each uploaded file must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    setStatus("idle");
    if (field === "qualifications") {
      setFiles((current) => ({
        ...current,
        qualifications: current.qualifications.map((file, itemIndex) =>
          itemIndex === index ? selected : file,
        ),
      }));
      return;
    }
    setFiles((current) => ({ ...current, [field]: selected }));
  }

  function nextStep() {
    if (!formRef.current?.reportValidity()) return;
    setMessage("");
    setStep((current) => Math.min(current + 1, steps.length - 1));
  }

  function previousStep() {
    setMessage("");
    setStep((current) => Math.max(current - 1, 0));
  }

  async function submitApplication(event) {
    event.preventDefault();
    setStatus("submitting");
    setMessage("");

    const payload = new FormData();
    payload.append("application", JSON.stringify(application));
    if (files.photo) payload.append("photo", files.photo);
    if (files.idProof) payload.append("idProofFile", files.idProof);
    files.qualifications.forEach((file, index) => {
      if (file) payload.append(`qualificationDoc${index}`, file);
    });

    try {
      const response = await fetch("/api/applications", {
        method: "POST",
        body: payload,
      });
      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.message || "We couldn't submit your application.");
      }

      setStatus("success");
      setMessage(result.message || "Your application has been submitted.");
    } catch (error) {
      setStatus("error");
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const currentYear = new Date().getFullYear();

  return (
    <div
      className="admission-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && status !== "submitting") onClose();
      }}
    >
      <section
        className="admission-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admission-title"
        ref={dialogRef}
        tabIndex={-1}
      >
        <button
          className="admission-close"
          type="button"
          aria-label="Close admission form"
          onClick={onClose}
          disabled={status === "submitting"}
        >
          <X size={19} />
        </button>

        {status === "success" ? (
          <div className="admission-success">
            <span className="admission-success-icon"><CheckCircle2 size={30} /></span>
            <h1 id="admission-title">Application received</h1>
            <p>{message}</p>
            <p className="admission-success-note">
              The admissions team can follow up using the contact details you provided.
            </p>
            <button className="admission-button admission-button-primary" type="button" onClick={onClose}>
              Done <Check size={16} />
            </button>
          </div>
        ) : (
          <>
            <header className="admission-heading">
              <h1 id="admission-title">Student Admission Form</h1>
              <p>Complete all sections to apply for admission. Your information is secure and confidential.</p>
            </header>

            <ol className="admission-stepper" aria-label="Admission form progress">
              {steps.map(({ title, icon: Icon }, index) => {
                const isComplete = index < step;
                const isCurrent = index === step;
                return (
                  <li
                    className={`admission-step${isCurrent ? " is-current" : ""}${isComplete ? " is-complete" : ""}`}
                    aria-current={isCurrent ? "step" : undefined}
                    key={title}
                  >
                    <span className="admission-step-icon">
                      {isComplete ? <Check size={15} /> : <Icon size={15} />}
                    </span>
                    <span className="admission-step-title">{title}</span>
                  </li>
                );
              })}
            </ol>

            <form className="admission-card" ref={formRef} onSubmit={submitApplication}>
              <div className="admission-card-heading">
                <h2>{detailTitles[step]}</h2>
              </div>

              {step === 0 && (
                <div className="admission-fields">
                  <label className="admission-field admission-field-full">
                    Candidate Name <em>*</em>
                    <input
                      name="candidateName"
                      autoComplete="name"
                      value={application.candidateName}
                      onChange={updateApplication}
                      minLength={2}
                      maxLength={100}
                      required
                    />
                  </label>
                  <label className="admission-field">
                    Father&apos;s Name
                    <input name="fatherName" value={application.fatherName} onChange={updateApplication} maxLength={100} />
                  </label>
                  <label className="admission-field">
                    Mother&apos;s Name
                    <input name="motherName" value={application.motherName} onChange={updateApplication} maxLength={100} />
                  </label>
                  <label className="admission-field">
                    Date of Birth
                    <input
                      name="dateOfBirth"
                      type="date"
                      max={today}
                      value={application.dateOfBirth}
                      onChange={updateApplication}
                    />
                  </label>
                  <label className="admission-field">
                    Gender <em>*</em>
                    <select name="gender" value={application.gender} onChange={updateApplication} required>
                      <option value="">Select</option>
                      <option>Female</option>
                      <option>Male</option>
                      <option>Other</option>
                      <option>Prefer not to say</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    Category
                    <select name="category" value={application.category} onChange={updateApplication}>
                      <option value="">Select</option>
                      <option>General</option>
                      <option>OBC</option>
                      <option>SC</option>
                      <option>ST</option>
                      <option>EWS</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    ID Proof Type
                    <select name="idProofType" value={application.idProofType} onChange={updateApplication}>
                      <option value="">Select</option>
                      <option>Aadhaar Card</option>
                      <option>PAN Card</option>
                      <option>Passport</option>
                      <option>Voter ID</option>
                      <option>Driving Licence</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    ID Proof Number
                    <input
                      name="idProofNumber"
                      value={application.idProofNumber}
                      onChange={updateApplication}
                      maxLength={40}
                    />
                  </label>
                  <label className="admission-field admission-file-field">
                    Photo
                    <span className="admission-file-control">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => selectFile(event, "photo")}
                      />
                      <span className="admission-upload-icon"><Upload size={15} /></span>
                      <span>{files.photo ? files.photo.name : "Click to upload file"}</span>
                    </span>
                    <small>JPG, PNG or WebP · up to 2 MB</small>
                  </label>
                  <label className="admission-field admission-field-full admission-proof-field">
                    Upload ID Proof <em>*</em>
                    <span className="admission-file-control">
                      <input
                        type="file"
                        accept=".pdf,image/jpeg,image/png,image/webp"
                        onChange={(event) => selectFile(event, "idProof")}
                        required
                      />
                      <span className="admission-upload-icon"><Upload size={15} /></span>
                      <span>{files.idProof ? files.idProof.name : "Click to upload file"}</span>
                    </span>
                    <small>PDF, JPG, PNG or WebP · up to 2 MB</small>
                  </label>
                  <label className="admission-field admission-field-half">
                    Are you employed?
                    <select name="employmentStatus" value={application.employmentStatus} onChange={updateApplication}>
                      <option value="">Select</option>
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </label>
                </div>
              )}

              {step === 1 && (
                <div className="admission-fields">
                  <label className="admission-field">
                    Contact Number
                    <input
                      name="contactNumber"
                      type="tel"
                      autoComplete="tel"
                      value={application.contactNumber}
                      onChange={updateApplication}
                      minLength={7}
                      maxLength={20}
                      pattern={String.raw`[+\d\s\(\)\-]{7,20}`}
                    />
                  </label>
                  <label className="admission-field">
                    Email <em>*</em>
                    <input
                      name="email"
                      type="email"
                      autoComplete="email"
                      value={application.email}
                      onChange={updateApplication}
                      maxLength={254}
                      required
                    />
                  </label>
                  <label className="admission-field">
                    Father&apos;s Contact
                    <input
                      name="fatherContact"
                      type="tel"
                      value={application.fatherContact}
                      onChange={updateApplication}
                      maxLength={20}
                      pattern={String.raw`[+\d\s\(\)\-]{7,20}`}
                    />
                  </label>
                  <label className="admission-field">
                    Mother&apos;s Contact
                    <input
                      name="motherContact"
                      type="tel"
                      value={application.motherContact}
                      onChange={updateApplication}
                      maxLength={20}
                      pattern={String.raw`[+\d\s\(\)\-]{7,20}`}
                    />
                  </label>
                  <label className="admission-field">
                    Country
                    <select name="country" value={application.country} onChange={updateApplication}>
                      <option>India</option>
                      <option>Other</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    Nationality
                    <input name="nationality" value={application.nationality} onChange={updateApplication} maxLength={80} />
                  </label>
                  <label className="admission-field">
                    State
                    <input name="state" autoComplete="address-level1" value={application.state} onChange={updateApplication} maxLength={100} />
                  </label>
                  <label className="admission-field">
                    City
                    <input name="city" autoComplete="address-level2" value={application.city} onChange={updateApplication} maxLength={100} />
                  </label>
                  <label className="admission-field admission-field-full">
                    Address
                    <textarea
                      name="address"
                      autoComplete="street-address"
                      value={application.address}
                      onChange={updateApplication}
                      rows={3}
                      maxLength={300}
                    />
                  </label>
                  <label className="admission-field admission-field-half">
                    Pincode
                    <input
                      name="pincode"
                      autoComplete="postal-code"
                      inputMode="numeric"
                      value={application.pincode}
                      onChange={updateApplication}
                      maxLength={10}
                    />
                  </label>
                </div>
              )}

              {step === 2 && (
                <div className="admission-table-wrap">
                  <table className="admission-qualification-table">
                    <thead>
                      <tr>
                        <th>Examination</th>
                        <th>Year of Passing</th>
                        <th>Board/University</th>
                        <th>Percentage/CGPA</th>
                        <th>Upload Document</th>
                      </tr>
                    </thead>
                    <tbody>
                      {qualificationRows.map((examination, index) => (
                        <tr key={examination}>
                          <th scope="row">{examination}</th>
                          <td>
                            <input
                              aria-label={`${examination} year of passing`}
                              type="number"
                              min={1950}
                              max={currentYear}
                              value={application.qualifications[index].year}
                              onChange={(event) => updateQualification(index, "year", event.target.value)}
                              placeholder="Year"
                            />
                          </td>
                          <td>
                            <input
                              aria-label={`${examination} board or university`}
                              value={application.qualifications[index].boardUniversity}
                              onChange={(event) => updateQualification(index, "boardUniversity", event.target.value)}
                              placeholder="Board/University"
                              maxLength={120}
                            />
                          </td>
                          <td>
                            <input
                              aria-label={`${examination} percentage or CGPA`}
                              value={application.qualifications[index].percentageCgpa}
                              onChange={(event) => updateQualification(index, "percentageCgpa", event.target.value)}
                              placeholder="% / CGPA"
                              maxLength={20}
                            />
                          </td>
                          <td>
                            <div className="admission-table-upload">
                              <input
                                aria-label={`${examination} supporting document`}
                                type="file"
                                accept=".pdf,image/jpeg,image/png,image/webp"
                                onChange={(event) => selectFile(event, "qualifications", index)}
                              />
                              {files.qualifications[index] && <small>{files.qualifications[index].name}</small>}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {step === 3 && (
                <div className="admission-fields">
                  <label className="admission-field">
                    Course Type <em>*</em>
                    <select name="courseType" value={application.courseType} onChange={updateApplication} required>
                      <option value="">Select</option>
                      <option>Undergraduate</option>
                      <option>Postgraduate</option>
                      <option>Doctoral</option>
                      <option>Diploma</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    Faculty <em>*</em>
                    <select name="faculty" value={application.faculty} onChange={updateApplication} required>
                      <option value="">Select</option>
                      {faculties.map((faculty) => <option key={faculty}>{faculty}</option>)}
                    </select>
                  </label>
                  <label className="admission-field">
                    Course <em>*</em>
                    <select name="course" value={application.course} onChange={updateApplication} required>
                      <option value="">Select</option>
                      {courses.map((course) => <option key={course}>{course}</option>)}
                    </select>
                  </label>
                  <label className="admission-field">
                    Stream <em>*</em>
                    <select name="stream" value={application.stream} onChange={updateApplication} required>
                      <option value="">Select</option>
                      <option>Computer Science</option>
                      <option>Engineering</option>
                      <option>Data Science</option>
                      <option>Commerce</option>
                      <option>Legal Studies</option>
                      <option>Agriculture</option>
                      <option>Paramedical Sciences</option>
                      <option>Other / to be advised</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    Stream Fee
                    <input
                      name="streamFee"
                      value={application.streamFee}
                      onChange={updateApplication}
                      placeholder="To be confirmed by admissions"
                      maxLength={40}
                    />
                  </label>
                  <label className="admission-field">
                    Year
                    <input name="year" value={application.year} readOnly />
                  </label>
                  <label className="admission-field">
                    Month Session
                    <input name="monthSession" value={application.monthSession} onChange={updateApplication} maxLength={40} />
                  </label>
                  <label className="admission-field">
                    Session
                    <input name="session" value={application.session} onChange={updateApplication} maxLength={40} />
                  </label>
                  <label className="admission-field">
                    Mode of Study <em>*</em>
                    <select name="studyMode" value={application.studyMode} onChange={updateApplication} required>
                      <option value="">Select</option>
                      <option>Full-time</option>
                      <option>Part-time</option>
                    </select>
                  </label>
                  <label className="admission-field">
                    Hostel Facility <em>*</em>
                    <select name="hostelFacility" value={application.hostelFacility} onChange={updateApplication} required>
                      <option value="">Select</option>
                      <option>Required</option>
                      <option>Not required</option>
                    </select>
                  </label>
                  <label className="admission-field admission-field-half">
                    Duration
                    <input
                      name="duration"
                      value={application.duration}
                      onChange={updateApplication}
                      placeholder="e.g. 3 Years"
                      maxLength={40}
                    />
                  </label>
                </div>
              )}

              {message && (
                <p className={`admission-message ${status === "error" ? "is-error" : ""}`} role={status === "error" ? "alert" : "status"}>
                  {message}
                </p>
              )}

              <div className="admission-actions">
                {step > 0 ? (
                  <button className="admission-button admission-button-back" type="button" onClick={previousStep} disabled={status === "submitting"}>
                    <ArrowLeft size={15} /> Back
                  </button>
                ) : <span />}
                {step < steps.length - 1 ? (
                  <button className="admission-button admission-button-primary" type="button" onClick={nextStep}>
                    Next <ArrowRight size={15} />
                  </button>
                ) : (
                  <button className="admission-button admission-button-submit" type="submit" disabled={status === "submitting"}>
                    {status === "submitting" ? "Submitting…" : "Submit application"}
                    {status !== "submitting" && <Check size={15} />}
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  );
}

export default AdmissionForm;
