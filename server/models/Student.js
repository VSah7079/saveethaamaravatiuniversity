import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    enrollmentNo: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      minlength: 4,
      maxlength: 32,
      match: /^[A-Z0-9][A-Z0-9/-]{2,31}$/,
      unique: true,
    },
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    fatherName: { type: String, trim: true, maxlength: 100, default: "" },
    motherName: { type: String, trim: true, maxlength: 100, default: "" },
    course: { type: String, required: true, trim: true, maxlength: 120 },
    stream: { type: String, required: true, trim: true, maxlength: 120 },
    rollNo: { type: String, trim: true, maxlength: 32, default: "" },
    academicSession: { type: String, trim: true, maxlength: 40, default: "" },
    year: { type: String, trim: true, maxlength: 40, default: "" },
    semester: { type: String, trim: true, maxlength: 40, default: "" },
    examSchedule: {
      type: [{
        subjectCode: { type: String, trim: true, maxlength: 32, default: "" },
        subjectName: { type: String, trim: true, required: true, maxlength: 120 },
        examDate: { type: String, trim: true, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
        timing: { type: String, trim: true, required: true, maxlength: 60 },
      }],
      default: [],
    },
    admitCards: {
      type: [{
        year: { type: String, trim: true, maxlength: 40, default: "" },
        semester: { type: String, trim: true, maxlength: 40, default: "" },
        academicSession: { type: String, trim: true, maxlength: 40, default: "" },
        papers: {
          type: [{
            subjectCode: { type: String, trim: true, maxlength: 32, default: "" },
            subjectName: { type: String, trim: true, required: true, maxlength: 120 },
            examDate: { type: String, trim: true, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
            timing: { type: String, trim: true, required: true, maxlength: 60 },
          }],
          default: [],
        },
      }],
      default: [],
    },
    results: {
      type: [{
        year: { type: String, trim: true, maxlength: 40, default: "" },
        semester: { type: String, trim: true, required: true, maxlength: 40 },
        academicSession: { type: String, trim: true, maxlength: 40, default: "" },
        subjects: {
          type: [{
            subjectCode: { type: String, trim: true, maxlength: 32, default: "" },
            subjectName: { type: String, trim: true, required: true, maxlength: 120 },
            theoryMax: { type: Number, default: null },
            theoryObtained: { type: Number, default: null },
            practicalMax: { type: Number, default: null },
            practicalObtained: { type: Number, default: null },
          }],
          default: [],
        },
      }],
      default: [],
    },
    documentAccess: {
      idCard: { type: Boolean, default: true },
      admitCard: { type: Boolean, default: true },
      results: { type: Boolean, default: true },
    },
    address: { type: String, trim: true, maxlength: 300, default: "" },
    location: { type: String, trim: true, maxlength: 120, default: "" },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      unique: true,
    },
    phone: { type: String, trim: true, maxlength: 20, default: "" },
    dateOfBirth: { type: Date },
    gender: { type: String, trim: true, maxlength: 40, default: "" },
    category: { type: String, trim: true, maxlength: 40, default: "" },
    photoUrl: { type: String, trim: true, maxlength: 2048, default: "" },
    photoData: {
      type: Buffer,
      select: false,
      validate: {
        validator: (value) => !value || value.length <= 2 * 1024 * 1024,
        message: "Student photo must be 2 MB or smaller.",
      },
    },
    photoContentType: {
      type: String,
      enum: ["", "image/jpeg", "image/png", "image/webp"],
      default: "",
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: /^scrypt\$32768\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/,
    },
    passwordResetRequired: { type: Boolean, default: false },
    status: { type: String, enum: ["active", "suspended"], default: "active", index: true },
  },
  { timestamps: true },
);

export default mongoose.model("Student", studentSchema);
