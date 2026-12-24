import mongoose from "mongoose";

const documentSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },
    contentType: {
      type: String,
      enum: ["application/pdf", "image/jpeg", "image/png", "image/webp"],
      required: true,
    },
  },
  { _id: false },
);

const qualificationSchema = new mongoose.Schema(
  {
    examination: {
      type: String,
      enum: ["Secondary", "Sr. Secondary", "Graduation", "Post Graduation", "Other"],
      required: true,
    },
    year: { type: Number, min: 1950, max: new Date().getFullYear() },
    boardUniversity: { type: String, trim: true, maxlength: 120, default: "" },
    percentageCgpa: { type: String, trim: true, maxlength: 20, default: "" },
    document: { type: documentSchema, default: undefined },
  },
  { _id: false },
);

const admissionApplicationSchema = new mongoose.Schema(
  {
    candidateName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    fatherName: { type: String, trim: true, maxlength: 100, default: "" },
    motherName: { type: String, trim: true, maxlength: 100, default: "" },
    dateOfBirth: { type: Date },
    gender: { type: String, enum: ["Female", "Male", "Other", "Prefer not to say"], required: true },
    category: { type: String, enum: ["", "General", "OBC", "SC", "ST", "EWS", "Other"], default: "" },
    idProofType: {
      type: String,
      enum: ["", "Aadhaar Card", "PAN Card", "Passport", "Voter ID", "Driving Licence", "Other"],
      default: "",
    },
    idProofNumber: { type: String, trim: true, maxlength: 40, default: "" },
    employmentStatus: { type: String, enum: ["", "Yes", "No"], default: "" },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    contactNumber: { type: String, trim: true, maxlength: 20, default: "" },
    fatherContact: { type: String, trim: true, maxlength: 20, default: "" },
    motherContact: { type: String, trim: true, maxlength: 20, default: "" },
    country: { type: String, enum: ["India", "Other"], default: "India" },
    nationality: { type: String, trim: true, maxlength: 80, default: "" },
    address: { type: String, trim: true, maxlength: 300, default: "" },
    city: { type: String, trim: true, maxlength: 100, default: "" },
    state: { type: String, trim: true, maxlength: 100, default: "" },
    pincode: { type: String, trim: true, maxlength: 10, default: "" },
    qualifications: { type: [qualificationSchema], required: true, validate: (value) => value.length === 5 },
    courseType: { type: String, enum: ["Undergraduate", "Postgraduate", "Doctoral", "Diploma"], required: true },
    faculty: {
      type: String,
      enum: [
        "Engineering & Technology",
        "Computer Science & Technology",
        "Commerce & Management",
        "Legal Studies",
        "Agriculture",
        "Paramedical Sciences",
      ],
      required: true,
    },
    course: { type: String, enum: ["B.Tech", "M.Tech", "B.Sc", "MBA", "Computer Science", "Law", "Other"], required: true },
    stream: {
      type: String,
      enum: [
        "Computer Science",
        "Engineering",
        "Data Science",
        "Commerce",
        "Legal Studies",
        "Agriculture",
        "Paramedical Sciences",
        "Other / to be advised",
      ],
      required: true,
    },
    streamFee: { type: String, trim: true, maxlength: 40, default: "" },
    year: { type: String, enum: ["2026"], required: true },
    monthSession: { type: String, trim: true, maxlength: 40, default: "" },
    session: { type: String, trim: true, maxlength: 40, default: "" },
    studyMode: { type: String, enum: ["Full-time", "Part-time"], required: true },
    hostelFacility: { type: String, enum: ["Required", "Not required"], required: true },
    duration: { type: String, trim: true, maxlength: 40, default: "" },
    photo: { type: documentSchema, default: undefined },
    idProofFile: { type: documentSchema, required: true },
  },
  { timestamps: true },
);

export default mongoose.model("AdmissionApplication", admissionApplicationSchema);
