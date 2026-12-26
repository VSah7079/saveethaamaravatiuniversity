import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import multer from "multer";
import mongoose from "mongoose";
import { randomBytes } from "node:crypto";
import { existsSync, realpathSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import AdmissionApplication from "./models/AdmissionApplication.js";
import Admin from "./models/Admin.js";
import AdminSession from "./models/AdminSession.js";
import Inquiry from "./models/Inquiry.js";
import LoginAttempt from "./models/LoginAttempt.js";
import PortalSettings from "./models/PortalSettings.js";
import Student from "./models/Student.js";
import StudentSession from "./models/StudentSession.js";
import {
  normalizeStudentInput,
  parseStudentCsv,
  isValidStudentPhoto,
  StudentCsvError,
  StudentInputError,
} from "./lib/studentInput.js";
import {
  createSessionToken,
  hashPassword,
  hashRateLimitKey,
  hashSessionToken,
  verifyPassword,
} from "./lib/studentAuth.js";

const currentDir = dirname(fileURLToPath(import.meta.url));
const clientDistCandidates = [
  resolve(currentDir, "../client/dist"),
  resolve(process.cwd(), "client/dist"),
  resolve(process.cwd(), "dist"),
];
const clientDistDir = clientDistCandidates.find((dir) => existsSync(join(dir, "index.html")))
  || resolve(currentDir, "../client/dist");
const clientIndexPath = join(clientDistDir, "index.html");

dotenv.config({ path: join(currentDir, ".env") });

const app = express();
const rawPort = process.env.PORT ? String(process.env.PORT).trim() : "";
const isNamedSocket = Boolean(rawPort) && Number.isNaN(Number(rawPort));
const listenPort = isNamedSocket ? rawPort : (Number(rawPort) || 5000);
const host = process.env.HOST || "0.0.0.0";
const configuredClientOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)
  .flatMap((origin) => {
    const candidate = /^https?:\/\//i.test(origin) ? origin : `https://${origin}`;
    try {
      return [new URL(candidate).origin];
    } catch {
      console.error(`CONFIG WARNING: Ignoring invalid CLIENT_ORIGIN entry "${origin}".`);
      return [];
    }
  });
const allowedClientOrigins = new Set(configuredClientOrigins);
if (process.env.NODE_ENV !== "production") {
  allowedClientOrigins.add("http://localhost:5173");
  allowedClientOrigins.add("http://127.0.0.1:5173");
}
const sessionCookieName = "sau_student_session";
const adminSessionCookieName = "sau_admin_session";
const parsedSessionHours = Number(process.env.SESSION_HOURS);
const sessionHours = Number.isFinite(parsedSessionHours) && parsedSessionHours >= 1 && parsedSessionHours <= 168
  ? parsedSessionHours
  : 8;
const parsedIdleMinutes = Number(process.env.IDLE_TIMEOUT_MINUTES);
const idleTimeoutMinutes = Number.isFinite(parsedIdleMinutes) && parsedIdleMinutes >= 5 && parsedIdleMinutes <= 480
  ? parsedIdleMinutes
  : 30;
const sessionDurationMs = sessionHours * 60 * 60 * 1000;
const idleTimeoutMs = idleTimeoutMinutes * 60 * 1000;
const activityTouchIntervalMs = 60 * 1000;
const loginWindowMs = 15 * 60 * 1000;
const maxLoginAttempts = 12;
const sessionCookieOptions = [
  "Path=/api",
  "HttpOnly",
  "SameSite=Strict",
  ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
];
let dummyPasswordHashPromise;
const allowedPrograms = new Set([
  "Engineering & Technology",
  "Computer Science",
  "Commerce & Management",
  "Legal Studies",
  "Other / not sure yet",
]);
const allowedImageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);
const allowedDocumentTypes = new Set([...allowedImageTypes, "application/pdf"]);
const qualificationNames = ["Secondary", "Sr. Secondary", "Graduation", "Post Graduation", "Other"];
const applicationUploadFields = [
  { name: "photo", maxCount: 1 },
  { name: "idProofFile", maxCount: 1 },
  ...qualificationNames.map((_name, index) => ({ name: `qualificationDoc${index}`, maxCount: 1 })),
];
function filterUploadedFile(_request, file, callback) {
  const acceptedTypes =
    file.fieldname === "photo" || file.fieldname === "seal"
      ? allowedImageTypes
      : allowedDocumentTypes;
  if (acceptedTypes.has(file.mimetype)) return callback(null, true);
  const error = new Error(file.fieldname === "photo"
    ? "Choose a JPG, PNG, or WebP photo."
    : "Choose a PDF, JPG, PNG, or WebP document.");
  error.code = "INVALID_UPLOAD_TYPE";
  return callback(error);
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 7, fields: 1, fieldSize: 64 * 1024 },
  fileFilter: filterUploadedFile,
});
const studentPhotoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 30, fieldSize: 512 * 1024 },
  fileFilter: filterUploadedFile,
});

const trustedProxyHops = Number(process.env.TRUST_PROXY_HOPS) || 0;
if (trustedProxyHops > 0) app.set("trust proxy", trustedProxyHops);
app.disable("x-powered-by");
app.use((request, response, next) => {
  response.setHeader("X-Content-Type-Options", "nosniff");
  response.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  response.setHeader("X-Frame-Options", "DENY");
  response.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    response.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
    response.setHeader(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: blob: https:",
        "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
        "frame-ancestors 'none'",
      ].join("; "),
    );
  }
  next();
});
app.use(cors({ origin: [...allowedClientOrigins], credentials: true }));
app.use(express.json({ limit: "10kb" }));

function getSessionToken(request, cookieName = sessionCookieName) {
  const cookies = request.headers.cookie?.split(";") ?? [];
  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");
    if (separator < 0 || cookie.slice(0, separator).trim() !== cookieName) continue;
    return cookie.slice(separator + 1).trim();
  }
  return "";
}

function setSessionCookie(response, token, cookieName = sessionCookieName, maxAgeSeconds = Math.floor(sessionDurationMs / 1000)) {
  const safeMaxAge = Math.max(0, Math.floor(maxAgeSeconds));
  response.append(
    "Set-Cookie",
    `${cookieName}=${token}; ${sessionCookieOptions.join("; ")}; Max-Age=${safeMaxAge}`,
  );
}

function getEffectiveSessionExpiry(session, nowMs = Date.now()) {
  const absoluteExpiresAt = new Date(session.expiresAt).getTime();
  const lastActiveMs = new Date(session.lastActiveAt ?? session.updatedAt ?? session.createdAt ?? nowMs).getTime();
  const idleExpiresAt = lastActiveMs + idleTimeoutMs;
  return {
    absoluteExpiresAt,
    idleExpiresAt,
    effectiveExpiresAt: Math.min(absoluteExpiresAt, idleExpiresAt),
    lastActiveMs,
  };
}

function isPassiveSessionCheck(request) {
  return request.method === "GET" && request.query?.check === "1";
}

function serializeSessionMeta(session) {
  const { absoluteExpiresAt, idleExpiresAt, effectiveExpiresAt } = getEffectiveSessionExpiry(session);
  return {
    expiresAt: new Date(effectiveExpiresAt).toISOString(),
    absoluteExpiresAt: new Date(absoluteExpiresAt).toISOString(),
    idleExpiresAt: new Date(idleExpiresAt).toISOString(),
    sessionHours,
    idleTimeoutMinutes,
  };
}

function clearSessionCookie(response, cookieName = sessionCookieName) {
  response.append(
    "Set-Cookie",
    `${cookieName}=; ${sessionCookieOptions.join("; ")}; Max-Age=0`,
  );
}

function requestHasAllowedOrigin(request) {
  const requestOrigin = request.headers.origin;
  return !requestOrigin || allowedClientOrigins.has(requestOrigin);
}

function requireAllowedOrigin(request, response, next) {
  if (!requestHasAllowedOrigin(request)) {
    return response.status(403).json({ message: "Request origin is not allowed." });
  }
  return next();
}

function getDummyPasswordHash() {
  if (!dummyPasswordHashPromise) {
    dummyPasswordHashPromise = hashPassword("invalid-student-login-attempt");
  }
  return dummyPasswordHashPromise;
}

function generateTemporaryPassword(dateOfBirth) {
  if (dateOfBirth instanceof Date && !Number.isNaN(dateOfBirth.valueOf())) {
    return String(dateOfBirth.getUTCFullYear());
  }
  if (typeof dateOfBirth === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)) {
    return dateOfBirth.slice(0, 4);
  }
  return `SAU${randomBytes(18).toString("base64url")}`;
}

async function recordLoginAttempt(ipAddress, accountType) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - loginWindowMs);
  const expiresAt = new Date(now.getTime() + loginWindowMs);
  const rateLimitId = hashRateLimitKey(`${accountType}:${ipAddress}`);
  const attempt = await LoginAttempt.findOneAndUpdate(
    { _id: rateLimitId },
    [
      {
        $set: {
          attempts: {
            $cond: [
              { $gt: ["$windowStartedAt", cutoff] },
              { $add: [{ $ifNull: ["$attempts", 0] }, 1] },
              1,
            ],
          },
          windowStartedAt: {
            $cond: [
              { $gt: ["$windowStartedAt", cutoff] },
              "$windowStartedAt",
              now,
            ],
          },
          expiresAt,
        },
      },
    ],
    { upsert: true, new: true, updatePipeline: true },
  );
  return { id: rateLimitId, attempts: attempt.attempts };
}

async function requireStudentSession(request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: "Student services are temporarily unavailable." });
  }

  const token = getSessionToken(request);
  if (!token) {
    return response.status(401).json({
      code: "AUTH_REQUIRED",
      message: "Please sign in to access your student profile.",
    });
  }

  try {
    const now = new Date();
    const session = await StudentSession.findOne({
      tokenHash: hashSessionToken(token),
    });
    if (!session) {
      clearSessionCookie(response);
      return response.status(401).json({
        code: "SESSION_EXPIRED",
        message: "Your session has expired. Please sign in again.",
      });
    }

    const { absoluteExpiresAt, idleExpiresAt, lastActiveMs } = getEffectiveSessionExpiry(session, now.getTime());
    if (now.getTime() >= absoluteExpiresAt) {
      await StudentSession.deleteOne({ _id: session._id });
      clearSessionCookie(response);
      return response.status(401).json({
        code: "SESSION_EXPIRED",
        message: "Your session has expired. Please sign in again.",
      });
    }
    if (now.getTime() >= idleExpiresAt) {
      await StudentSession.deleteOne({ _id: session._id });
      clearSessionCookie(response);
      return response.status(401).json({
        code: "SESSION_INACTIVE",
        message: `You were signed out after ${idleTimeoutMinutes} minutes of inactivity. Please sign in again.`,
      });
    }

    const student = await Student.findOne({ _id: session.studentId, status: "active" });
    if (!student) {
      await StudentSession.deleteOne({ _id: session._id });
      clearSessionCookie(response);
      return response.status(401).json({
        code: "ACCOUNT_UNAVAILABLE",
        message: "Your student account is unavailable.",
      });
    }

    if (!isPassiveSessionCheck(request) && now.getTime() - lastActiveMs >= activityTouchIntervalMs) {
      session.lastActiveAt = now;
      await StudentSession.updateOne({ _id: session._id }, { $set: { lastActiveAt: now } });
    }

    request.student = student;
    request.studentSession = session;
    return next();
  } catch (error) {
    return next(error);
  }
}

async function requireAdminSession(request, response, next) {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: "Admin services are temporarily unavailable." });
  }

  const token = getSessionToken(request, adminSessionCookieName);
  if (!token) {
    return response.status(401).json({
      code: "AUTH_REQUIRED",
      message: "Admin sign-in is required.",
    });
  }

  try {
    const now = new Date();
    const session = await AdminSession.findOne({
      tokenHash: hashSessionToken(token),
    });
    if (!session) {
      clearSessionCookie(response, adminSessionCookieName);
      return response.status(401).json({
        code: "SESSION_EXPIRED",
        message: "Your admin session has expired. Please sign in again.",
      });
    }

    const { absoluteExpiresAt, idleExpiresAt, lastActiveMs } = getEffectiveSessionExpiry(session, now.getTime());
    if (now.getTime() >= absoluteExpiresAt) {
      await AdminSession.deleteOne({ _id: session._id });
      clearSessionCookie(response, adminSessionCookieName);
      return response.status(401).json({
        code: "SESSION_EXPIRED",
        message: "Your admin session has expired. Please sign in again.",
      });
    }
    if (now.getTime() >= idleExpiresAt) {
      await AdminSession.deleteOne({ _id: session._id });
      clearSessionCookie(response, adminSessionCookieName);
      return response.status(401).json({
        code: "SESSION_INACTIVE",
        message: `You were signed out after ${idleTimeoutMinutes} minutes of inactivity. Please sign in again.`,
      });
    }

    const admin = await Admin.findOne({ _id: session.adminId, status: "active" });
    if (!admin) {
      await AdminSession.deleteOne({ _id: session._id });
      clearSessionCookie(response, adminSessionCookieName);
      return response.status(401).json({
        code: "ACCOUNT_UNAVAILABLE",
        message: "This admin account is unavailable.",
      });
    }

    if (!isPassiveSessionCheck(request) && now.getTime() - lastActiveMs >= activityTouchIntervalMs) {
      session.lastActiveAt = now;
      await AdminSession.updateOne({ _id: session._id }, { $set: { lastActiveAt: now } });
    }

    request.admin = admin;
    request.adminSession = session;
    return next();
  } catch (error) {
    return next(error);
  }
}

function serializeExamSchedule(schedule = []) {
  return schedule.map(({ subjectCode, subjectName, examDate, timing }) => ({
    subjectCode,
    subjectName,
    examDate,
    timing,
  }));
}

function serializeAdmitCards(admitCards = []) {
  return admitCards.map((entry) => ({
    year: entry.year || "",
    semester: entry.semester || "",
    academicSession: entry.academicSession || "",
    papers: serializeExamSchedule(entry.papers || []),
  }));
}

function serializeResults(results = []) {
  return results.map((entry) => ({
    year: entry.year || "",
    semester: entry.semester,
    academicSession: entry.academicSession || "",
    subjects: (entry.subjects || []).map((subject) => ({
      subjectCode: subject.subjectCode || "",
      subjectName: subject.subjectName,
      theoryMax: subject.theoryMax ?? null,
      theoryObtained: subject.theoryObtained ?? null,
      practicalMax: subject.practicalMax ?? null,
      practicalObtained: subject.practicalObtained ?? null,
    })),
  }));
}

function serializeDocumentAccess(access) {
  return {
    idCard: access?.idCard !== false,
    admitCard: access?.admitCard !== false,
    results: access?.results !== false,
  };
}

function serializeStudent(student) {
  const id = student._id.toString();
  return {
    id,
    enrollmentNo: student.enrollmentNo,
    fullName: student.fullName,
    fatherName: student.fatherName,
    motherName: student.motherName,
    course: student.course,
    stream: student.stream,
    rollNo: student.rollNo,
    academicSession: student.academicSession,
    year: student.year || "",
    semester: student.semester,
    examSchedule: serializeExamSchedule(student.examSchedule),
    admitCards: serializeAdmitCards(student.admitCards),
    results: serializeResults(student.results),
    documentAccess: serializeDocumentAccess(student.documentAccess),
    address: student.address,
    location: student.location,
    email: student.email,
    phone: student.phone,
    dateOfBirth: student.dateOfBirth?.toISOString().slice(0, 10) ?? "",
    gender: student.gender,
    category: student.category,
    photoUrl: student.photoUrl,
    photoPath: student.photoContentType ? `/api/admin/students/${id}/photo` : "",
    passwordResetRequired: student.passwordResetRequired,
    status: student.status,
    createdAt: student.createdAt,
    updatedAt: student.updatedAt,
  };
}

function getStudentInputFromRequest(request) {
  const input = { ...(request.body ?? {}) };
  if (typeof input.examSchedule === "string") {
    try {
      input.examSchedule = JSON.parse(input.examSchedule);
    } catch {
      throw new StudentInputError("Enter a valid exam schedule.");
    }
  }
  if (typeof input.admitCards === "string") {
    try {
      input.admitCards = JSON.parse(input.admitCards);
    } catch {
      throw new StudentInputError("Enter valid admit cards.");
    }
  }
  if (typeof input.results === "string") {
    try {
      input.results = JSON.parse(input.results);
    } catch {
      throw new StudentInputError("Enter valid semester results.");
    }
  }
  if (typeof input.documentAccess === "string") {
    try {
      input.documentAccess = JSON.parse(input.documentAccess);
    } catch {
      throw new StudentInputError("Enter valid document access settings.");
    }
  }
  return input;
}

function sendStudentPhoto(response, student) {
  if (!student?.photoData || !student.photoContentType) {
    return response.status(404).json({ message: "Student photo was not found." });
  }
  response.setHeader("Cache-Control", "private, no-store");
  response.setHeader("Content-Type", student.photoContentType);
  response.setHeader("Content-Length", student.photoData.length);
  return response.send(student.photoData);
}

let lastDbErrorCode = "";

app.get("/api/health", (_request, response) => {
  const connected = mongoose.connection.readyState === 1;
  response.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
    ...(connected || !lastDbErrorCode ? {} : { reason: lastDbErrorCode }),
  });
});

app.post("/api/auth/student/login", async (request, response, next) => {
  if (!requestHasAllowedOrigin(request)) {
    return response.status(403).json({ message: "Request origin is not allowed." });
  }
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: "Student sign-in is temporarily unavailable." });
  }

  const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body?.password === "string" ? request.body.password : "";
  if (email.length > 254 || password.length > 128) {
    return response.status(400).json({ message: "Enter a valid email address and password." });
  }

  try {
    const rateLimit = await recordLoginAttempt(
      request.ip || request.socket.remoteAddress || "unknown",
      "student",
    );
    if (rateLimit.attempts > maxLoginAttempts) {
      return response.status(429).json({ message: "Too many sign-in attempts. Try again in 15 minutes." });
    }

    const student = email ? await Student.findOne({ email }).select("+passwordHash") : null;
    const passwordHash = student?.passwordHash ?? await getDummyPasswordHash();
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!student || student.status !== "active" || !passwordMatches) {
      return response.status(401).json({ message: "Invalid email or password." });
    }

    const now = Date.now();
    const token = createSessionToken();
    const session = await StudentSession.create({
      studentId: student._id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(now + sessionDurationMs),
      lastActiveAt: new Date(now),
    });
    await LoginAttempt.deleteOne({ _id: rateLimit.id });
    response.setHeader("Cache-Control", "no-store");
    setSessionCookie(response, token);
    return response.json({
      message: "Signed in.",
      passwordResetRequired: student.passwordResetRequired,
      session: serializeSessionMeta(session),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/auth/session", async (request, response, next) => {
  response.setHeader("Cache-Control", "no-store");
  if (mongoose.connection.readyState !== 1) {
    return response.json({ authenticated: false, role: null });
  }

  const scope = request.query?.scope === "admin" ? "admin" : "student";
  if (scope === "admin") {
    const adminToken = getSessionToken(request, adminSessionCookieName);
    if (adminToken) {
      try {
        const now = new Date();
        const session = await AdminSession.findOne({ tokenHash: hashSessionToken(adminToken) });
        if (session) {
          const { absoluteExpiresAt, idleExpiresAt } = getEffectiveSessionExpiry(session, now.getTime());
          if (now.getTime() < absoluteExpiresAt && now.getTime() < idleExpiresAt) {
            const admin = await Admin.findOne({ _id: session.adminId, status: "active" });
            if (admin) {
              return response.json({
                authenticated: true,
                role: "admin",
                admin: { fullName: admin.fullName, email: admin.email },
                session: serializeSessionMeta(session),
              });
            }
          }
        }
      } catch (error) {
        return next(error);
      }
    }
    return response.json({ authenticated: false, role: null });
  }

  const studentToken = getSessionToken(request, sessionCookieName);
  if (studentToken) {
    try {
      const now = new Date();
      const session = await StudentSession.findOne({ tokenHash: hashSessionToken(studentToken) });
      if (session) {
        const { absoluteExpiresAt, idleExpiresAt } = getEffectiveSessionExpiry(session, now.getTime());
        if (now.getTime() < absoluteExpiresAt && now.getTime() < idleExpiresAt) {
          const student = await Student.findOne({ _id: session.studentId, status: "active" });
          if (student) {
            return response.json({
              authenticated: true,
              role: "student",
              student: student.passwordResetRequired
                ? {
                    fullName: student.fullName,
                    email: student.email,
                    passwordResetRequired: true,
                  }
                : {
                    enrollmentNo: student.enrollmentNo,
                    fullName: student.fullName,
                    documentAccess: serializeDocumentAccess(student.documentAccess),
                    email: student.email,
                    photoUrl: student.photoContentType ? "/api/students/me/photo" : student.photoUrl,
                    passwordResetRequired: false,
                  },
              session: serializeSessionMeta(session),
            });
          }
        }
      }
    } catch (error) {
      return next(error);
    }
  }

  return response.json({ authenticated: false, role: null });
});

async function getIdCardSealUrl() {
  const settings = await PortalSettings.findById("default", { idCardSealContentType: 1, updatedAt: 1 }).lean();
  if (!settings?.idCardSealContentType) return "";
  const version = settings.updatedAt ? new Date(settings.updatedAt).getTime() : Date.now();
  return `/api/settings/id-card-seal?v=${version}`;
}

app.get("/api/settings/id-card-seal", async (_request, response, next) => {
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: "Seal service is temporarily unavailable." });
  }
  try {
    const settings = await PortalSettings.findById("default").select("+idCardSealData");
    if (!settings?.idCardSealData || !settings.idCardSealContentType) {
      return response.status(404).end();
    }
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Content-Type", settings.idCardSealContentType);
    response.setHeader("Content-Length", settings.idCardSealData.length);
    return response.send(settings.idCardSealData);
  } catch (error) {
    return next(error);
  }
});

app.get("/api/students/me", requireStudentSession, async (request, response, next) => {
  const student = request.student;
  response.setHeader("Cache-Control", "no-store");
  if (student.passwordResetRequired) {
    return response.json({
      student: {
        fullName: student.fullName,
        email: student.email,
        passwordResetRequired: true,
      },
      session: serializeSessionMeta(request.studentSession),
    });
  }
  let idCardSealUrl = "";
  try {
    idCardSealUrl = await getIdCardSealUrl();
  } catch (error) {
    return next(error);
  }
  return response.json({
    student: {
      enrollmentNo: student.enrollmentNo,
      fullName: student.fullName,
      fatherName: student.fatherName,
      motherName: student.motherName,
      course: student.course,
      stream: student.stream,
      rollNo: student.rollNo,
      academicSession: student.academicSession,
      year: student.year || "",
      semester: student.semester,
      examSchedule: serializeExamSchedule(student.examSchedule),
      admitCards: serializeAdmitCards(student.admitCards),
      results: serializeResults(student.results),
      documentAccess: serializeDocumentAccess(student.documentAccess),
      address: student.address,
      location: student.location,
      email: student.email,
      phone: student.phone,
      dateOfBirth: student.dateOfBirth?.toISOString().slice(0, 10) ?? "",
      gender: student.gender,
      category: student.category,
      photoUrl: student.photoContentType ? "/api/students/me/photo" : student.photoUrl,
      idCardSealUrl,
      passwordResetRequired: false,
    },
    session: serializeSessionMeta(request.studentSession),
  });
});

app.get("/api/students/me/photo", requireStudentSession, async (request, response, next) => {
  if (request.student.passwordResetRequired) {
    return response.status(403).json({ message: "Change your temporary password before accessing student documents." });
  }
  try {
    const student = await Student.findOne({
      _id: request.student._id,
      status: "active",
    }).select("+photoData");
    return sendStudentPhoto(response, student);
  } catch (error) {
    return next(error);
  }
});

app.post("/api/auth/student/logout", requireAllowedOrigin, requireStudentSession, async (request, response, next) => {
  try {
    await StudentSession.deleteOne({ _id: request.studentSession._id });
    clearSessionCookie(response);
    response.setHeader("Cache-Control", "no-store");
    return response.json({ message: "Signed out." });
  } catch (error) {
    return next(error);
  }
});

app.post(
  "/api/auth/student/change-password",
  requireAllowedOrigin,
  requireStudentSession,
  async (request, response, next) => {
    const currentPassword = typeof request.body?.currentPassword === "string"
      ? request.body.currentPassword
      : "";
    const newPassword = typeof request.body?.newPassword === "string"
      ? request.body.newPassword
      : "";
    if (
      currentPassword.length > 128 ||
      newPassword.length < 4 ||
      newPassword.length > 128 ||
      currentPassword === newPassword
    ) {
      return response.status(400).json({
        message: "Enter your current password and a different new password of at least 4 characters.",
      });
    }

    try {
      const student = await Student.findOne({
        _id: request.student._id,
        status: "active",
      }).select("+passwordHash");
      if (!student || !(await verifyPassword(currentPassword, student.passwordHash))) {
        return response.status(401).json({ message: "Current password is incorrect." });
      }

      student.passwordHash = await hashPassword(newPassword);
      student.passwordResetRequired = false;
      await student.save();
      await StudentSession.deleteMany({ studentId: student._id });

      const now = Date.now();
      const token = createSessionToken();
      const session = await StudentSession.create({
        studentId: student._id,
        tokenHash: hashSessionToken(token),
        expiresAt: new Date(now + sessionDurationMs),
        lastActiveAt: new Date(now),
      });
      setSessionCookie(response, token);
      response.setHeader("Cache-Control", "no-store");
      return response.json({
        message: "Password changed.",
        session: serializeSessionMeta(session),
      });
    } catch (error) {
      return next(error);
    }
  },
);

app.post("/api/auth/admin/login", async (request, response, next) => {
  if (!requestHasAllowedOrigin(request)) {
    return response.status(403).json({ message: "Request origin is not allowed." });
  }
  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({ message: "Admin sign-in is temporarily unavailable." });
  }

  const email = typeof request.body?.email === "string" ? request.body.email.trim().toLowerCase() : "";
  const password = typeof request.body?.password === "string" ? request.body.password : "";
  if (email.length > 254 || password.length > 128) {
    return response.status(400).json({ message: "Enter a valid email address and password." });
  }

  try {
    const rateLimit = await recordLoginAttempt(
      request.ip || request.socket.remoteAddress || "unknown",
      "admin",
    );
    if (rateLimit.attempts > maxLoginAttempts) {
      return response.status(429).json({ message: "Too many sign-in attempts. Try again in 15 minutes." });
    }

    const admin = email ? await Admin.findOne({ email }).select("+passwordHash") : null;
    const passwordHash = admin?.passwordHash ?? await getDummyPasswordHash();
    const passwordMatches = await verifyPassword(password, passwordHash);
    if (!admin || admin.status !== "active" || !passwordMatches) {
      return response.status(401).json({ message: "Invalid email or password." });
    }

    const now = Date.now();
    const token = createSessionToken();
    const session = await AdminSession.create({
      adminId: admin._id,
      tokenHash: hashSessionToken(token),
      expiresAt: new Date(now + sessionDurationMs),
      lastActiveAt: new Date(now),
    });
    await LoginAttempt.deleteOne({ _id: rateLimit.id });
    response.setHeader("Cache-Control", "no-store");
    setSessionCookie(response, token, adminSessionCookieName);
    return response.json({
      message: "Signed in.",
      session: serializeSessionMeta(session),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/me", requireAdminSession, (request, response) => {
  response.setHeader("Cache-Control", "no-store");
  return response.json({
    admin: {
      fullName: request.admin.fullName,
      email: request.admin.email,
    },
    session: serializeSessionMeta(request.adminSession),
  });
});

app.post(
  "/api/auth/admin/logout",
  requireAllowedOrigin,
  requireAdminSession,
  async (request, response, next) => {
  try {
    await AdminSession.deleteOne({ _id: request.adminSession._id });
    clearSessionCookie(response, adminSessionCookieName);
    response.setHeader("Cache-Control", "no-store");
    return response.json({ message: "Signed out." });
  } catch (error) {
    return next(error);
  }
  },
);

app.get("/api/admin/settings", requireAdminSession, async (_request, response, next) => {
  try {
    const idCardSealUrl = await getIdCardSealUrl();
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      hasCustomSeal: Boolean(idCardSealUrl),
      idCardSealUrl,
    });
  } catch (error) {
    return next(error);
  }
});

app.post(
  "/api/admin/settings/id-card-seal",
  requireAllowedOrigin,
  requireAdminSession,
  studentPhotoUpload.single("seal"),
  async (request, response, next) => {
    try {
      if (!request.file || !isValidStudentPhoto(request.file)) {
        return response.status(400).json({ message: "Upload a valid JPG, PNG, or WebP seal image (max 2 MB)." });
      }
      if (request.file.buffer.length > 2 * 1024 * 1024) {
        return response.status(413).json({ message: "ID card seal image must be 2 MB or smaller." });
      }
      const settings = await PortalSettings.findByIdAndUpdate(
        "default",
        {
          $set: {
            idCardSealData: request.file.buffer,
            idCardSealContentType: request.file.mimetype,
          },
        },
        { upsert: true, returnDocument: "after", runValidators: false },
      );
      const version = settings.updatedAt ? new Date(settings.updatedAt).getTime() : Date.now();
      response.setHeader("Cache-Control", "no-store");
      return response.json({
        message: "ID card seal uploaded successfully.",
        hasCustomSeal: true,
        idCardSealUrl: `/api/settings/id-card-seal?v=${version}`,
      });
    } catch (error) {
      return next(error);
    }
  },
);

app.delete(
  "/api/admin/settings/id-card-seal",
  requireAllowedOrigin,
  requireAdminSession,
  async (_request, response, next) => {
    try {
      await PortalSettings.findByIdAndUpdate(
        "default",
        { $unset: { idCardSealData: 1 }, $set: { idCardSealContentType: "" } },
        { upsert: false },
      );
      response.setHeader("Cache-Control", "no-store");
      return response.json({
        message: "Custom seal removed. Default seal will be shown on ID cards.",
        hasCustomSeal: false,
        idCardSealUrl: "",
      });
    } catch (error) {
      return next(error);
    }
  },
);

app.get("/api/admin/overview", requireAdminSession, async (_request, response, next) => {
  try {
    const [
      totalStudents,
      activeStudents,
      suspendedStudents,
      studentsWithAdmitCards,
      studentsWithResults,
      totalInquiries,
      totalApplications,
      recentStudents,
    ] = await Promise.all([
      Student.countDocuments(),
      Student.countDocuments({ status: "active" }),
      Student.countDocuments({ status: "suspended" }),
      Student.countDocuments({
        $or: [
          { "admitCards.0": { $exists: true } },
          { "examSchedule.0": { $exists: true } },
        ],
      }),
      Student.countDocuments({ "results.0": { $exists: true } }),
      Inquiry.countDocuments(),
      AdmissionApplication.countDocuments(),
      Student.find({})
        .sort({ createdAt: -1, _id: -1 })
        .limit(6),
    ]);

    response.setHeader("Cache-Control", "no-store");
    return response.json({
      stats: {
        totalStudents,
        activeStudents,
        suspendedStudents,
        studentsWithAdmitCards,
        studentsWithResults,
        totalInquiries,
        totalApplications,
      },
      recentStudents: recentStudents.map(serializeStudent),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/inquiries", requireAdminSession, async (_request, response, next) => {
  try {
    const inquiries = await Inquiry.find({})
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .lean();
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      inquiries: inquiries.map((item) => ({
        id: item._id.toString(),
        name: item.name,
        email: item.email,
        phone: item.phone,
        program: item.program,
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/applications", requireAdminSession, async (_request, response, next) => {
  try {
    const applications = await AdmissionApplication.find(
      {},
      {
        candidateName: 1,
        fatherName: 1,
        email: 1,
        contactNumber: 1,
        courseType: 1,
        faculty: 1,
        course: 1,
        stream: 1,
        studyMode: 1,
        hostelFacility: 1,
        city: 1,
        state: 1,
        year: 1,
        createdAt: 1,
      },
    )
      .sort({ createdAt: -1, _id: -1 })
      .limit(100)
      .lean();
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      applications: applications.map((item) => ({
        id: item._id.toString(),
        candidateName: item.candidateName,
        fatherName: item.fatherName || "",
        email: item.email,
        contactNumber: item.contactNumber || "",
        courseType: item.courseType,
        faculty: item.faculty,
        course: item.course,
        stream: item.stream,
        studyMode: item.studyMode,
        hostelFacility: item.hostelFacility,
        location: [item.city, item.state].filter(Boolean).join(", "),
        year: item.year || "",
        createdAt: item.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/students", requireAdminSession, async (request, response, next) => {
  const search = typeof request.query.search === "string" ? request.query.search.trim() : "";
  const page = request.query.page === undefined ? 1 : Number(request.query.page);
  if (search.length > 100 || !Number.isInteger(page) || page < 1 || page > 100000) {
    return response.status(400).json({ message: "Enter a valid student search and page number." });
  }

  const pageSize = 25;
  const filter = search
    ? {
        $or: ["enrollmentNo", "fullName", "email"].map((field) => ({
          [field]: new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"),
        })),
      }
    : {};

  try {
    const [students, total] = await Promise.all([
      Student.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * pageSize)
        .limit(pageSize),
      Student.countDocuments(filter),
    ]);
    response.setHeader("Cache-Control", "no-store");
    return response.json({
      students: students.map(serializeStudent),
      page,
      pageSize,
      total,
      pages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (error) {
    return next(error);
  }
});

app.get("/api/admin/students/:id/photo", requireAdminSession, async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid student record ID." });
  }
  try {
    const student = await Student.findById(request.params.id).select("+photoData");
    return sendStudentPhoto(response, student);
  } catch (error) {
    return next(error);
  }
});

app.post(
  "/api/admin/students",
  requireAllowedOrigin,
  requireAdminSession,
  studentPhotoUpload.single("photo"),
  async (request, response, next) => {
  try {
    const profile = normalizeStudentInput(getStudentInputFromRequest(request), {
      requirePassword: false,
      allowPassword: false,
    });
    if (request.file && !isValidStudentPhoto(request.file)) {
      return response.status(400).json({ message: "The uploaded photo file is invalid." });
    }
    const temporaryPassword = generateTemporaryPassword(profile.dateOfBirth);
    const student = await Student.create({
      ...profile,
      ...(request.file
        ? {
            photoUrl: "",
            photoData: request.file.buffer,
            photoContentType: request.file.mimetype,
          }
        : {}),
      passwordHash: await hashPassword(temporaryPassword),
      passwordResetRequired: true,
    });
    response.setHeader("Cache-Control", "no-store");
    return response.status(201).json({
      student: serializeStudent(student),
      credentials: [{
        email: student.email,
        enrollmentNo: student.enrollmentNo,
        temporaryPassword,
      }],
      message: "Student record created.",
    });
  } catch (error) {
    if (error instanceof StudentInputError) {
      return response.status(400).json({ message: error.message });
    }
    if (error.code === 11000) {
      return response.status(409).json({
        message: "A student with this enrollment number or email already exists.",
      });
    }
    return next(error);
  }
  },
);

app.post(
  "/api/admin/students/import",
  requireAllowedOrigin,
  requireAdminSession,
  express.text({ type: ["text/csv", "text/plain"], limit: "2mb" }),
  async (request, response, next) => {
    let rows;
    try {
      rows = parseStudentCsv(request.body);
    } catch (error) {
      if (error instanceof StudentCsvError) {
        return response.status(400).json({ message: error.message });
      }
      return next(error);
    }

    const credentials = [];
    const rejected = [];
    for (let index = 0; index < rows.length; index += 1) {
      try {
        const profile = normalizeStudentInput(rows[index], {
          requirePassword: false,
          allowPassword: false,
        });
        const temporaryPassword = generateTemporaryPassword(profile.dateOfBirth);
        const student = await Student.create({
          ...profile,
          passwordHash: await hashPassword(temporaryPassword),
          passwordResetRequired: true,
        });
        credentials.push({
          email: student.email,
          enrollmentNo: student.enrollmentNo,
          temporaryPassword,
        });
      } catch (error) {
        if (error instanceof StudentInputError) {
          rejected.push({ row: index + 2, message: error.message });
          continue;
        }
        if (error.code === 11000) {
          rejected.push({
            row: index + 2,
            message: "Enrollment number or email already exists.",
          });
          continue;
        }
        console.error(`Student import stopped at CSV row ${index + 2}:`, error);
        response.setHeader("Cache-Control", "no-store");
        return response.status(503).json({
          message: "Import stopped because of a database error. Download credentials for imported rows before retrying.",
          imported: credentials.length,
          credentials,
          rejected,
          failedRow: index + 2,
        });
      }
    }

    response.setHeader("Cache-Control", "no-store");
    return response.json({
      message: `Imported ${credentials.length} student${credentials.length === 1 ? "" : "s"}; ${rejected.length} row${rejected.length === 1 ? "" : "s"} rejected.`,
      imported: credentials.length,
      credentials,
      rejected,
    });
  },
);

app.patch(
  "/api/admin/students/:id",
  requireAllowedOrigin,
  requireAdminSession,
  studentPhotoUpload.single("photo"),
  async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid student record ID." });
  }

  try {
    const updates = normalizeStudentInput(getStudentInputFromRequest(request), {
      partial: true,
      allowPassword: false,
    });
    if (request.file && !isValidStudentPhoto(request.file)) {
      return response.status(400).json({ message: "The uploaded photo file is invalid." });
    }
    const update = { $set: updates };
    if (request.file) {
      update.$set.photoUrl = "";
      update.$set.photoData = request.file.buffer;
      update.$set.photoContentType = request.file.mimetype;
    } else if (updates.photoUrl) {
      update.$unset = { photoData: 1, photoContentType: 1 };
    }

    const student = await Student.findByIdAndUpdate(
      request.params.id,
      update,
      { new: true, runValidators: true },
    );
    if (!student) return response.status(404).json({ message: "Student record was not found." });

    response.setHeader("Cache-Control", "no-store");
    return response.json({
      student: serializeStudent(student),
      message: "Student record updated.",
    });
  } catch (error) {
    if (error instanceof StudentInputError) {
      return response.status(400).json({ message: error.message });
    }
    if (error.code === 11000) {
      return response.status(409).json({
        message: "A student with this enrollment number or email already exists.",
      });
    }
    return next(error);
  }
  },
);

app.post(
  "/api/admin/students/:id/reset-password",
  requireAllowedOrigin,
  requireAdminSession,
  async (request, response, next) => {
    if (!mongoose.isValidObjectId(request.params.id)) {
      return response.status(400).json({ message: "Invalid student record ID." });
    }
    const newPassword = typeof request.body?.newPassword === "string"
      ? request.body.newPassword.trim()
      : "";
    if (newPassword.length < 4 || newPassword.length > 128) {
      return response.status(400).json({
        message: "Enter a new password of at least 4 digits/characters (max 128).",
      });
    }
    try {
      const student = await Student.findById(request.params.id);
      if (!student) return response.status(404).json({ message: "Student record was not found." });

      student.passwordHash = await hashPassword(newPassword);
      student.passwordResetRequired = false;
      await student.save();
      await StudentSession.deleteMany({ studentId: student._id });

      response.setHeader("Cache-Control", "no-store");
      return response.json({
        message: `Password updated for ${student.fullName}. Previous sessions have been signed out.`,
      });
    } catch (error) {
      return next(error);
    }
  },
);

app.patch("/api/admin/students/:id/status", requireAllowedOrigin, requireAdminSession, async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid student record ID." });
  }
  const { status } = request.body ?? {};
  if (status !== "active" && status !== "suspended") {
    return response.status(400).json({ message: "Choose an active or suspended student status." });
  }

  try {
    const student = await Student.findByIdAndUpdate(
      request.params.id,
      { $set: { status } },
      { new: true, runValidators: true },
    );
    if (!student) return response.status(404).json({ message: "Student record was not found." });

    if (status === "suspended") await StudentSession.deleteMany({ studentId: student._id });
    response.setHeader("Cache-Control", "no-store");
    return response.json({ student: serializeStudent(student), message: "Student status updated." });
  } catch (error) {
    return next(error);
  }
});

app.delete("/api/admin/students/:id", requireAllowedOrigin, requireAdminSession, async (request, response, next) => {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: "Invalid student record ID." });
  }

  try {
    const student = await Student.findByIdAndDelete(request.params.id);
    if (!student) return response.status(404).json({ message: "Student record was not found." });

    await StudentSession.deleteMany({ studentId: student._id });
    response.setHeader("Cache-Control", "no-store");
    return response.json({ message: "Student record deleted." });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/inquiries", requireAllowedOrigin, async (request, response, next) => {
  const { name, email, phone, program } = request.body ?? {};

  if (
    typeof name !== "string" ||
    name.trim().length < 2 ||
    name.trim().length > 100 ||
    typeof email !== "string" ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    typeof phone !== "string" ||
    phone.trim().length < 7 ||
    phone.trim().length > 20 ||
    typeof program !== "string" ||
    !allowedPrograms.has(program)
  ) {
    return response.status(400).json({ message: "Please provide valid enquiry details." });
  }

  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({
      message: "Enquiries are temporarily unavailable. Please contact info@sauni.in.",
    });
  }

  try {
    const rateLimit = await recordLoginAttempt(
      request.ip || request.socket.remoteAddress || "unknown",
      "inquiry",
    );
    if (rateLimit.attempts > 20) {
      return response.status(429).json({ message: "Too many enquiries submitted. Please try again shortly." });
    }

    const inquiry = await Inquiry.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      program,
    });
    return response.status(201).json({ id: inquiry.id, message: "Enquiry received." });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/applications", requireAllowedOrigin, upload.fields(applicationUploadFields), async (request, response, next) => {
  let application;
  try {
    application = JSON.parse(request.body?.application ?? "");
  } catch {
    return response.status(400).json({ message: "Please submit valid application details." });
  }

  const isText = (value, min, max) =>
    typeof value === "string" && value.trim().length >= min && value.trim().length <= max;
  const isOptionalText = (value, max) => value === "" || isText(value, 1, max);
  const isPhone = (value) =>
    value === "" ||
    (typeof value === "string" &&
      /^[+0-9()\s-]{7,20}$/.test(value) &&
      value.replace(/\D/g, "").length >= 7);
  const validDate = (value) => {
    if (value === "") return true;
    const date = new Date(value);
    return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(date.valueOf()) &&
      date.toISOString().slice(0, 10) === value &&
      date < new Date();
  };
  const validEmail =
    typeof application?.email === "string" &&
    application.email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(application.email);
  const files = request.files ?? {};
  const getFile = (name) => files[name]?.[0];
  const isValidFile = (file) => {
    if (!file) return false;
    if (
      file.mimetype === "application/pdf" &&
      file.buffer.toString("ascii", 0, 5) === "%PDF-"
    ) return true;
    if (
      file.mimetype === "image/jpeg" &&
      file.buffer[0] === 0xff &&
      file.buffer[1] === 0xd8 &&
      file.buffer[2] === 0xff
    ) return true;
    if (
      file.mimetype === "image/png" &&
      file.buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    ) return true;
    return file.mimetype === "image/webp" &&
      file.buffer.toString("ascii", 0, 4) === "RIFF" &&
      file.buffer.toString("ascii", 8, 12) === "WEBP";
  };
  const validQualifications = Array.isArray(application?.qualifications) &&
    application.qualifications.length === qualificationNames.length &&
    application.qualifications.every((qualification, index) => {
      if (!qualification || qualification.examination !== qualificationNames[index]) return false;
      const year = qualification.year;
      return (
        (year === "" || (
          /^\d{4}$/.test(String(year)) &&
          Number(year) >= 1950 &&
          Number(year) <= new Date().getFullYear()
        )) &&
        isOptionalText(qualification.boardUniversity, 120) &&
        isOptionalText(qualification.percentageCgpa, 20) &&
        (!getFile(`qualificationDoc${index}`) || isValidFile(getFile(`qualificationDoc${index}`)))
      );
    });
  const validPhoto = !getFile("photo") || (
    allowedImageTypes.has(getFile("photo").mimetype) && isValidFile(getFile("photo"))
  );
  const validIdProof = allowedDocumentTypes.has(getFile("idProofFile")?.mimetype) &&
    isValidFile(getFile("idProofFile"));
  const validApplication =
    application &&
    typeof application === "object" &&
    !Array.isArray(application) &&
    isText(application.candidateName, 2, 100) &&
    isOptionalText(application.fatherName, 100) &&
    isOptionalText(application.motherName, 100) &&
    validDate(application.dateOfBirth) &&
    ["Female", "Male", "Other", "Prefer not to say"].includes(application.gender) &&
    ["", "General", "OBC", "SC", "ST", "EWS", "Other"].includes(application.category) &&
    ["", "Aadhaar Card", "PAN Card", "Passport", "Voter ID", "Driving Licence", "Other"].includes(application.idProofType) &&
    isOptionalText(application.idProofNumber, 40) &&
    ["", "Yes", "No"].includes(application.employmentStatus) &&
    validEmail &&
    isPhone(application.contactNumber) &&
    isPhone(application.fatherContact) &&
    isPhone(application.motherContact) &&
    ["India", "Other"].includes(application.country) &&
    isOptionalText(application.nationality, 80) &&
    isOptionalText(application.address, 300) &&
    isOptionalText(application.city, 100) &&
    isOptionalText(application.state, 100) &&
    (application.pincode === "" || /^[A-Za-z0-9 -]{3,10}$/.test(application.pincode)) &&
    validQualifications &&
    ["Undergraduate", "Postgraduate", "Doctoral", "Diploma"].includes(application.courseType) &&
    [
      "Engineering & Technology",
      "Computer Science & Technology",
      "Commerce & Management",
      "Legal Studies",
      "Agriculture",
      "Paramedical Sciences",
    ].includes(application.faculty) &&
    ["B.Tech", "M.Tech", "B.Sc", "MBA", "Computer Science", "Law", "Other"].includes(application.course) &&
    [
      "Computer Science",
      "Engineering",
      "Data Science",
      "Commerce",
      "Legal Studies",
      "Agriculture",
      "Paramedical Sciences",
      "Other / to be advised",
    ].includes(application.stream) &&
    isOptionalText(application.streamFee, 40) &&
    application.year === "2026" &&
    isOptionalText(application.monthSession, 40) &&
    isOptionalText(application.session, 40) &&
    ["Full-time", "Part-time"].includes(application.studyMode) &&
    ["Required", "Not required"].includes(application.hostelFacility) &&
    isOptionalText(application.duration, 40) &&
    validPhoto &&
    validIdProof;

  if (!validApplication) {
    return response.status(400).json({ message: "Please check the application details and uploaded documents, then try again." });
  }

  if (mongoose.connection.readyState !== 1) {
    return response.status(503).json({
      message: "Applications are temporarily unavailable. Please contact info@sauni.in.",
    });
  }

  try {
    const rateLimit = await recordLoginAttempt(
      request.ip || request.socket.remoteAddress || "unknown",
      "application",
    );
    if (rateLimit.attempts > 15) {
      return response.status(429).json({ message: "Too many applications submitted. Please try again later." });
    }

    const savedApplication = await AdmissionApplication.create({
      ...application,
      candidateName: application.candidateName.trim(),
      fatherName: application.fatherName.trim(),
      motherName: application.motherName.trim(),
      dateOfBirth: application.dateOfBirth ? new Date(application.dateOfBirth) : undefined,
      email: application.email.trim().toLowerCase(),
      contactNumber: application.contactNumber.trim(),
      fatherContact: application.fatherContact.trim(),
      motherContact: application.motherContact.trim(),
      nationality: application.nationality.trim(),
      address: application.address.trim(),
      city: application.city.trim(),
      state: application.state.trim(),
      pincode: application.pincode.trim(),
      qualifications: application.qualifications.map((qualification, index) => ({
        examination: qualification.examination,
        year: qualification.year ? Number(qualification.year) : undefined,
        boardUniversity: qualification.boardUniversity.trim(),
        percentageCgpa: qualification.percentageCgpa.trim(),
        document: getFile(`qualificationDoc${index}`)
          ? {
              data: getFile(`qualificationDoc${index}`).buffer,
              contentType: getFile(`qualificationDoc${index}`).mimetype,
            }
          : undefined,
      })),
      photo: getFile("photo")
        ? { data: getFile("photo").buffer, contentType: getFile("photo").mimetype }
        : undefined,
      idProofFile: {
        data: getFile("idProofFile").buffer,
        contentType: getFile("idProofFile").mimetype,
      },
    });
    return response.status(201).json({
      id: savedApplication.id,
      message: "Your application has been submitted.",
    });
  } catch (error) {
    return next(error);
  }
});

app.all("/api/*", (_request, response) => {
  response.status(404).json({ message: "API endpoint not found." });
});

if (existsSync(clientIndexPath)) {
  const logoPath = join(clientDistDir, "university-logo.png");
  app.get("/favicon.ico", (_request, response) => {
    if (existsSync(logoPath)) return response.sendFile(logoPath);
    return response.status(204).end();
  });
  app.use(
    "/assets",
    express.static(join(clientDistDir, "assets"), {
      immutable: true,
      maxAge: "1y",
      fallthrough: false,
    }),
  );
  app.use(
    express.static(clientDistDir, {
      index: false,
      maxAge: "1d",
    }),
  );
  app.get("*", (_request, response) => {
    response.setHeader("Cache-Control", "no-cache");
    return response.sendFile(clientIndexPath);
  });
} else {
  app.get("*", (_request, response) => {
    response.status(503).json({
      message: "Frontend build (client/dist) is missing. Run 'npm run build' and redeploy.",
    });
  });
}

app.use((error, _request, response, _next) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message = error.code === "LIMIT_FILE_SIZE"
      ? "Each uploaded file must be 2 MB or smaller."
      : error.code === "LIMIT_FIELD_VALUE"
        ? "Submitted form data is too large. Please reduce entries and try again."
        : "Please check the uploaded files and try again.";
    return response.status(status).json({ message });
  }
  if (error.code === "INVALID_UPLOAD_TYPE") {
    return response.status(400).json({ message: error.message });
  }
  if (error.status === 413 || error.type === "entity.too.large") {
    return response.status(413).json({ message: "CSV file must be 2 MB or smaller." });
  }
  console.error("API request failed:", error);
  response.status(500).json({ message: "We couldn't process your request. Please try again." });
});

export async function startServer() {
  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_ORIGIN) {
    console.error("CONFIG WARNING: CLIENT_ORIGIN is not set in production. Set https://sauni.in,https://www.sauni.in in Hostinger env vars.");
  } else if (
    process.env.NODE_ENV === "production" &&
    [...allowedClientOrigins].some((origin) => origin.startsWith("http://"))
  ) {
    console.error("CONFIG WARNING: CLIENT_ORIGIN contains an HTTP origin in production. Use HTTPS origins only.");
  }
  if (!process.env.MONGODB_URI) {
    lastDbErrorCode = "missing_mongodb_uri";
    console.error("CONFIG ERROR: MONGODB_URI is not set; database-backed API routes will return 503.");
  }

  let shuttingDown = false;
  let retryTimer = null;

  async function connectMongoWithRetry() {
    if (shuttingDown || !process.env.MONGODB_URI) return;
    try {
      await mongoose.connect(process.env.MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
      });
      lastDbErrorCode = "";
      await Promise.all([
        Student.createIndexes(),
        StudentSession.createIndexes(),
        LoginAttempt.createIndexes(),
        Admin.createIndexes(),
        AdminSession.createIndexes(),
        Inquiry.createIndexes(),
        AdmissionApplication.createIndexes(),
      ]);
      console.log("Connected to MongoDB");
    } catch (error) {
      lastDbErrorCode = error?.name === "MongooseServerSelectionError"
        ? "atlas_unreachable_check_ip_allowlist"
        : "mongodb_connection_failed";
      console.error(`MongoDB connection failed (${lastDbErrorCode}): ${error.message}`);
      if (!shuttingDown) {
        retryTimer = setTimeout(connectMongoWithRetry, 10000);
        retryTimer.unref?.();
      }
    }
  }

  if (process.env.MONGODB_URI) {
    mongoose.connection.on("error", (error) => {
      console.error("MongoDB connection error:", error.message);
    });
    mongoose.connection.on("disconnected", () => {
      if (!shuttingDown) console.warn("MongoDB disconnected.");
    });
    mongoose.connection.on("reconnected", () => {
      lastDbErrorCode = "";
      console.log("MongoDB reconnected.");
    });
  }

  const onListening = () => {
    console.log(
      `University portal listening (${isNamedSocket ? `socket ${listenTargetLabel()}` : `http://${host}:${listenPort}`}) | node=${process.version} | env=${process.env.NODE_ENV || "development"} | dist=${existsSync(clientIndexPath)} | hasMongoUri=${Boolean(process.env.MONGODB_URI)}`,
    );
    console.log(`Allowed origins: ${[...allowedClientOrigins].join(", ") || "(none)"}`);
    if (!existsSync(clientIndexPath)) {
      console.warn(`Frontend build not found at ${clientIndexPath}. Run "npm run build" before starting.`);
    }
  };
  function listenTargetLabel() {
    return String(listenPort);
  }
  const server = isNamedSocket
    ? app.listen(listenPort, onListening)
    : app.listen(listenPort, host, onListening);
  server.keepAliveTimeout = 65000;
  server.headersTimeout = 66000;

  connectMongoWithRetry();

  const shutdown = (signal) => {
    shuttingDown = true;
    if (retryTimer) clearTimeout(retryTimer);
    console.log(`${signal} received; shutting down gracefully...`);
    server.close(async () => {
      await mongoose.disconnect().catch(() => undefined);
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("unhandledRejection", (reason) => {
    console.error("Unhandled promise rejection:", reason);
  });
  process.once("uncaughtException", (error) => {
    console.error("Uncaught exception:", error);
    shutdown("uncaughtException");
  });

  return server;
}

function isRunningUnderTest() {
  return (
    Boolean(process.env.NODE_TEST_CONTEXT) ||
    process.execArgv.some((arg) => arg === "--test") ||
    process.argv.some((arg) => /\.test\.[cm]?js$/i.test(arg))
  );
}

function isEntryModule() {
  if (!process.argv[1]) return true;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

const isHostedLoader =
  Boolean(process.env.LSNODE_SOCKET) ||
  Boolean(process.env.PASSENGER_APP_ENV) ||
  Boolean(process.env.pm_id) ||
  /lsnode|passenger|pm2/i.test(process.argv[1] || "");

if (!isRunningUnderTest() && (isEntryModule() || isHostedLoader || process.env.NODE_ENV === "production")) {
  startServer().catch((error) => {
    console.error("API startup failed:", error);
    process.exitCode = 1;
  });
}

export { app };
