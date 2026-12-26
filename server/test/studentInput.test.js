import assert from "node:assert/strict";
import test from "node:test";
import {
  normalizeStudentInput,
  parseStudentCsv,
  isValidStudentPhoto,
  StudentCsvError,
  StudentInputError,
} from "../lib/studentInput.js";

const validStudent = {
  enrollmentNo: "sau/2026/001",
  fullName: "Sample Student",
  fatherName: "Sample Parent",
  motherName: "Sample Parent",
  course: "Bachelor of Computer Applications",
  stream: "Computer Science",
  address: "University campus",
  location: "Vijayawada",
  email: "SAMPLE@student.example",
  phone: "+91 98765 43210",
  dateOfBirth: "2005-01-01",
  gender: "Prefer not to say",
  category: "General",
  photoUrl: "/images/student.png",
  password: "a-secure-sample-password",
};

test("student input is normalized and date values are parsed", () => {
  const result = normalizeStudentInput(validStudent);

  assert.equal(result.enrollmentNo, "SAU/2026/001");
  assert.equal(result.email, "sample@student.example");
  assert.equal(result.dateOfBirth.toISOString(), "2005-01-01T00:00:00.000Z");
  assert.equal(result.password, validStudent.password);
});

test("student input rejects invalid dates, unsafe photo URLs, and unknown fields", () => {
  assert.throws(
    () => normalizeStudentInput({ ...validStudent, dateOfBirth: "2025-02-30" }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({ ...validStudent, photoUrl: "javascript:alert(1)" }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({ ...validStudent, isAdmin: true }),
    StudentInputError,
  );
});

test("student photo validation checks image signatures against the declared type", () => {
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0]);
  assert.equal(isValidStudentPhoto({ mimetype: "image/png", buffer: png }), true);
  assert.equal(isValidStudentPhoto({ mimetype: "image/jpeg", buffer: png }), false);
  assert.equal(isValidStudentPhoto({ mimetype: "image/svg+xml", buffer: Buffer.from("<svg/>") }), false);
  assert.equal(isValidStudentPhoto(null), false);
});

test("student updates cannot set fields outside the profile or change status", () => {
  assert.deepEqual(normalizeStudentInput({ course: "B.Tech" }, { partial: true }), {
    course: "B.Tech",
  });
  assert.throws(
    () => normalizeStudentInput({ status: "active" }, { partial: true }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({ password: "" }, { partial: true }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({ course: "" }, { partial: true }),
    StudentInputError,
  );
});

test("admit-card fields and exam schedules are normalized and validated", () => {
  const result = normalizeStudentInput(
    {
      rollNo: "11002886",
      academicSession: "2025-2028",
      semester: "2",
      examSchedule: [
        { subjectCode: "BCA201", subjectName: "Data Structures", examDate: "2026-06-07", timing: "10:00 AM - 12:00 PM" },
        { subjectCode: "", subjectName: "", examDate: "", timing: "" },
      ],
    },
    { partial: true },
  );

  assert.equal(result.rollNo, "11002886");
  assert.equal(result.academicSession, "2025-2028");
  assert.equal(result.semester, "2");
  assert.deepEqual(result.examSchedule, [
    { subjectCode: "BCA201", subjectName: "Data Structures", examDate: "2026-06-07", timing: "10:00 AM - 12:00 PM" },
  ]);
  assert.throws(
    () => normalizeStudentInput({
      examSchedule: [{ subjectCode: "", subjectName: "Data Structures", examDate: "2026-02-30", timing: "10:00 AM" }],
    }, { partial: true }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({ examSchedule: Array(31).fill({}) }, { partial: true }),
    StudentInputError,
  );
});

test("results and documentAccess settings are normalized and validated", () => {
  const result = normalizeStudentInput(
    {
      results: [
        {
          semester: "1",
          academicSession: "2018-2021",
          subjects: [
            {
              subjectCode: "BCA101",
              subjectName: "Computer Programming",
              theoryMax: 70,
              theoryObtained: 57,
              practicalMax: 30,
              practicalObtained: 21,
            },
            {
              subjectCode: "",
              subjectName: "",
              theoryMax: null,
              theoryObtained: null,
              practicalMax: null,
              practicalObtained: null,
            },
          ],
        },
        { semester: "", academicSession: "", subjects: [] },
      ],
      documentAccess: { idCard: true, admitCard: false, results: true },
    },
    { partial: true },
  );

  assert.deepEqual(result.results, [
    {
      year: "",
      semester: "1",
      academicSession: "2018-2021",
      subjects: [
        {
          subjectCode: "BCA101",
          subjectName: "Computer Programming",
          theoryMax: 70,
          theoryObtained: 57,
          practicalMax: 30,
          practicalObtained: 21,
        },
      ],
    },
  ]);
  assert.deepEqual(result.documentAccess, { idCard: true, admitCard: false, results: true });
  const admitResult = normalizeStudentInput(
    {
      year: "2nd Year",
      admitCards: [
        {
          year: "1st Year",
          semester: "2",
          academicSession: "2024-2027",
          papers: [
            { subjectCode: "BCA201", subjectName: "DBMS", examDate: "2025-05-10", timing: "10:00 AM - 12:00 PM" },
          ],
        },
        { year: "", semester: "", academicSession: "", papers: [] },
      ],
    },
    { partial: true },
  );
  assert.equal(admitResult.year, "2nd Year");
  assert.deepEqual(admitResult.admitCards, [
    {
      year: "1st Year",
      semester: "2",
      academicSession: "2024-2027",
      papers: [
        { subjectCode: "BCA201", subjectName: "DBMS", examDate: "2025-05-10", timing: "10:00 AM - 12:00 PM" },
      ],
    },
  ]);
  assert.throws(
    () => normalizeStudentInput({
      results: [{ semester: "1", subjects: [{ subjectName: "Math", theoryObtained: -5 }] }],
    }, { partial: true }),
    StudentInputError,
  );
  assert.throws(
    () => normalizeStudentInput({
      documentAccess: { idCard: "yes" },
    }, { partial: true }),
    StudentInputError,
  );
});

test("student CSV parsing handles quoted commas and maps headers to profile fields", () => {
  const [student] = parseStudentCsv(
    "\uFEFFenrollmentNo,fullName,email,course,stream,address\r\nSAU-2026-001,\"Doe, Jane\",jane@example.com,BCA,Computer Science,\"Campus, Block A\"\r\n",
  );
  const normalized = normalizeStudentInput(student, {
    requirePassword: false,
    allowPassword: false,
  });

  assert.equal(normalized.fullName, "Doe, Jane");
  assert.equal(normalized.address, "Campus, Block A");
  assert.equal(normalized.email, "jane@example.com");
  assert.equal(Object.hasOwn(normalized, "password"), false);
  assert.throws(
    () => parseStudentCsv("enrollmentNo,fullName,email,course,stream,examSchedule\nSAU1,Jane,jane@example.com,BCA,CS,[]\n"),
    StudentCsvError,
  );
});

test("student CSV rejects password columns, duplicate headers, and malformed quoting", () => {
  assert.throws(
    () => parseStudentCsv("enrollmentNo,fullName,email,course,stream,password\n"),
    StudentCsvError,
  );
  assert.throws(
    () => parseStudentCsv("enrollmentNo,fullName,email,course,stream,stream\n"),
    StudentCsvError,
  );
  assert.throws(
    () => parseStudentCsv('enrollmentNo,fullName,email,course,stream\nSAU-001,"Sample,Name'),
    StudentCsvError,
  );
});
