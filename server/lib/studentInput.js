const studentFieldNames = new Set([
  "enrollmentNo",
  "fullName",
  "fatherName",
  "motherName",
  "course",
  "stream",
  "rollNo",
  "academicSession",
  "year",
  "semester",
  "examSchedule",
  "admitCards",
  "results",
  "documentAccess",
  "address",
  "location",
  "email",
  "phone",
  "dateOfBirth",
  "gender",
  "category",
  "photoUrl",
]);
const requiredFields = ["enrollmentNo", "fullName", "course", "stream", "email"];
const csvStudentFields = [...studentFieldNames].filter(
  (field) =>
    field !== "examSchedule" &&
    field !== "admitCards" &&
    field !== "results" &&
    field !== "documentAccess",
);
const csvFields = new Set(csvStudentFields.map((field) => field.toLowerCase()));
const canonicalCsvFields = new Map(csvStudentFields.map((field) => [field.toLowerCase(), field]));

export class StudentInputError extends Error {}
export class StudentCsvError extends Error {}

export function isValidStudentPhoto(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) return false;
  const { buffer, mimetype } = file;
  if (
    mimetype === "image/jpeg" &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) return true;
  if (
    mimetype === "image/png" &&
    buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) return true;
  return mimetype === "image/webp" &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP";
}

function isValidDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) &&
    date.toISOString().slice(0, 10) === value &&
    date < new Date();
}

function normalizeExamSchedule(input) {
  if (!Array.isArray(input) || input.length > 30) {
    throw new StudentInputError("Enter a valid exam schedule with no more than 30 papers.");
  }
  return input.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new StudentInputError("Enter a valid exam schedule.");
    }
    const allowedKeys = ["subjectCode", "subjectName", "examDate", "timing"];
    if (Object.keys(item).some((key) => !allowedKeys.includes(key))) {
      throw new StudentInputError("The exam schedule contains unsupported fields.");
    }
    const subjectCode = readString(item, "subjectCode", 32);
    const subjectName = readString(item, "subjectName", 120);
    const examDate = readString(item, "examDate", 10);
    const timing = readString(item, "timing", 60);
    if (!subjectCode && !subjectName && !examDate && !timing) return [];
    if (
      !subjectName ||
      !/^\d{4}-\d{2}-\d{2}$/.test(examDate) ||
      Number.isNaN(new Date(`${examDate}T00:00:00.000Z`).valueOf()) ||
      new Date(`${examDate}T00:00:00.000Z`).toISOString().slice(0, 10) !== examDate ||
      !timing
    ) {
      throw new StudentInputError("Each exam paper needs a subject name, valid exam date, and timing.");
    }
    return [{ subjectCode, subjectName, examDate, timing }];
  });
}

function normalizeAdmitCards(input) {
  if (!Array.isArray(input) || input.length > 20) {
    throw new StudentInputError("Enter valid admit cards with no more than 20 entries.");
  }
  return input.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new StudentInputError("Enter valid admit card entries.");
    }
    const allowedKeys = ["year", "semester", "academicSession", "papers"];
    if (Object.keys(entry).some((key) => !allowedKeys.includes(key))) {
      throw new StudentInputError("The admit card entry contains unsupported fields.");
    }
    const year = readString(entry, "year", 40);
    const semester = readString(entry, "semester", 40);
    const academicSession = readString(entry, "academicSession", 40);
    const rawPapers = entry.papers === undefined ? [] : entry.papers;
    const papers = normalizeExamSchedule(rawPapers);
    if (!year && !semester && !academicSession && papers.length === 0) return [];
    if (!year && !semester) {
      throw new StudentInputError("Each admit card entry needs a year or semester.");
    }
    return [{ year, semester, academicSession, papers }];
  });
}

function readOptionalMark(item, key) {
  const raw = item[key];
  if (raw === undefined || raw === null || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0 || num > 1000) {
    throw new StudentInputError(`Enter a valid mark between 0 and 1000 for ${key}.`);
  }
  return Math.round(num * 100) / 100;
}

function normalizeResults(input) {
  if (!Array.isArray(input) || input.length > 20) {
    throw new StudentInputError("Enter valid semester results with no more than 20 semesters.");
  }
  return input.flatMap((entry) => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      throw new StudentInputError("Enter valid semester results.");
    }
    const allowedKeys = ["year", "semester", "academicSession", "subjects"];
    if (Object.keys(entry).some((key) => !allowedKeys.includes(key))) {
      throw new StudentInputError("The results contain unsupported fields.");
    }
    const year = readString(entry, "year", 40);
    const semester = readString(entry, "semester", 40);
    const academicSession = readString(entry, "academicSession", 40);
    const rawSubjects = entry.subjects === undefined ? [] : entry.subjects;
    if (!Array.isArray(rawSubjects) || rawSubjects.length > 30) {
      throw new StudentInputError("Each semester result can have at most 30 subjects.");
    }
    const subjects = rawSubjects.flatMap((subject) => {
      if (!subject || typeof subject !== "object" || Array.isArray(subject)) {
        throw new StudentInputError("Enter valid subject marks.");
      }
      const allowedSubjectKeys = [
        "subjectCode",
        "subjectName",
        "theoryMax",
        "theoryObtained",
        "practicalMax",
        "practicalObtained",
      ];
      if (Object.keys(subject).some((key) => !allowedSubjectKeys.includes(key))) {
        throw new StudentInputError("A subject row contains unsupported fields.");
      }
      const subjectCode = readString(subject, "subjectCode", 32);
      const subjectName = readString(subject, "subjectName", 120);
      const theoryMax = readOptionalMark(subject, "theoryMax");
      const theoryObtained = readOptionalMark(subject, "theoryObtained");
      const practicalMax = readOptionalMark(subject, "practicalMax");
      const practicalObtained = readOptionalMark(subject, "practicalObtained");
      if (
        !subjectCode &&
        !subjectName &&
        theoryMax === null &&
        theoryObtained === null &&
        practicalMax === null &&
        practicalObtained === null
      ) {
        return [];
      }
      if (!subjectName) {
        throw new StudentInputError("Each subject in a result needs a subject name.");
      }
      return [{
        subjectCode,
        subjectName,
        theoryMax,
        theoryObtained,
        practicalMax,
        practicalObtained,
      }];
    });

    if (!year && !semester && !academicSession && subjects.length === 0) return [];
    if (!semester) {
      throw new StudentInputError("Each result entry needs a semester label.");
    }
    return [{ year, semester, academicSession, subjects }];
  });
}

function normalizeDocumentAccess(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new StudentInputError("Enter valid document access settings.");
  }
  const allowedKeys = ["idCard", "admitCard", "results"];
  if (Object.keys(input).some((key) => !allowedKeys.includes(key))) {
    throw new StudentInputError("Document access contains unsupported fields.");
  }
  const normalized = {};
  for (const key of allowedKeys) {
    if (Object.hasOwn(input, key)) {
      if (typeof input[key] !== "boolean") {
        throw new StudentInputError(`Enter a valid boolean setting for ${key}.`);
      }
      normalized[key] = input[key];
    }
  }
  return {
    idCard: normalized.idCard ?? true,
    admitCard: normalized.admitCard ?? true,
    results: normalized.results ?? true,
  };
}

function readString(input, key, maxLength, { required = false, minLength = 0 } = {}) {
  const rawValue = input[key];
  if (typeof rawValue !== "string") {
    if (!required && rawValue === undefined) return "";
    throw new StudentInputError(`Enter a valid ${key}.`);
  }
  const value = rawValue.trim();
  if (required && value.length < Math.max(1, minLength)) {
    throw new StudentInputError(`Enter a valid ${key}.`);
  }
  if (value.length > maxLength || (value && value.length < minLength)) {
    throw new StudentInputError(`Enter a valid ${key}.`);
  }
  return value;
}

export function normalizeStudentInput(
  input,
  { partial = false, requirePassword = !partial, allowPassword = true } = {},
) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new StudentInputError("Submit a valid student record.");
  }
  const allowedFields = new Set([...studentFieldNames, "password"]);
  if (!allowPassword && Object.hasOwn(input, "password")) {
    throw new StudentInputError("Passwords must be generated by the server.");
  }
  if (Object.keys(input).some((key) => !allowedFields.has(key))) {
    throw new StudentInputError("The student record contains unsupported fields.");
  }

  const normalized = {};
  const fields = [
    ["enrollmentNo", 32, { required: !partial, minLength: 4 }],
    ["fullName", 100, { required: !partial, minLength: 2 }],
    ["fatherName", 100, {}],
    ["motherName", 100, {}],
    ["course", 120, { required: !partial }],
    ["stream", 120, { required: !partial }],
    ["rollNo", 32, {}],
    ["academicSession", 40, {}],
    ["year", 40, {}],
    ["semester", 40, {}],
    ["address", 300, {}],
    ["location", 120, {}],
    ["email", 254, { required: !partial }],
    ["phone", 20, {}],
    ["dateOfBirth", 10, {}],
    ["gender", 40, {}],
    ["category", 40, {}],
    ["photoUrl", 2048, {}],
  ];

  for (const [key, maxLength, options] of fields) {
    const present = Object.hasOwn(input, key);
    if (partial && !present) continue;
    if (!present && options.required) {
      throw new StudentInputError(`Enter a valid ${key}.`);
    }

    const fieldOptions = {
      ...options,
      required: options.required || (partial && requiredFields.includes(key)),
    };
    const value = readString(input, key, maxLength, fieldOptions);
    if (key === "enrollmentNo" && value && !/^[A-Z0-9][A-Z0-9/-]{2,31}$/i.test(value)) {
      throw new StudentInputError("Enter a valid enrollment number.");
    }
    if (key === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      throw new StudentInputError("Enter a valid email address.");
    }
    if (
      key === "phone" &&
      value &&
      (!/^[+0-9()\s-]{7,20}$/.test(value) || value.replace(/\D/g, "").length < 7)
    ) {
      throw new StudentInputError("Enter a valid phone number.");
    }
    if (key === "dateOfBirth" && value && !isValidDate(value)) {
      throw new StudentInputError("Enter a valid date of birth.");
    }
    if (
      key === "photoUrl" &&
      value &&
      !(/^https:\/\//i.test(value) || (value.startsWith("/") && !value.startsWith("//")))
    ) {
      throw new StudentInputError("Photo URL must use HTTPS or a site-relative path.");
    }

    normalized[key] = key === "enrollmentNo"
      ? value.toUpperCase()
      : key === "email"
        ? value.toLowerCase()
        : key === "dateOfBirth"
          ? value ? new Date(`${value}T00:00:00.000Z`) : null
          : value;
  }

  if (Object.hasOwn(input, "examSchedule")) {
    normalized.examSchedule = normalizeExamSchedule(input.examSchedule);
  }

  if (Object.hasOwn(input, "admitCards")) {
    normalized.admitCards = normalizeAdmitCards(input.admitCards);
  }

  if (Object.hasOwn(input, "results")) {
    normalized.results = normalizeResults(input.results);
  }

  if (Object.hasOwn(input, "documentAccess")) {
    normalized.documentAccess = normalizeDocumentAccess(input.documentAccess);
  }

  if (!partial) {
    for (const key of requiredFields) {
      if (!normalized[key]) throw new StudentInputError(`Enter a valid ${key}.`);
    }
  }

  if (Object.hasOwn(input, "password")) {
    const password = input.password;
    if (partial && password === "") {
      // A blank password field on profile updates means "leave unchanged".
    } else if (typeof password !== "string" || password.length < 12 || password.length > 128) {
      throw new StudentInputError("Password must be between 12 and 128 characters.");
    } else {
      normalized.password = password;
    }
  } else if (requirePassword) {
    throw new StudentInputError("A student password is required.");
  }

  if (partial && Object.keys(normalized).length === 0) {
    throw new StudentInputError("Provide at least one student field to update.");
  }
  return normalized;
}

export function parseStudentCsv(csvText) {
  if (typeof csvText !== "string" || csvText.length > 2 * 1024 * 1024) {
    throw new StudentCsvError("CSV file must be 2 MB or smaller.");
  }

  const source = csvText.replace(/^\uFEFF/, "");
  const records = [];
  let record = [];
  let field = "";
  let quoted = false;
  let quoteClosed = false;

  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoteClosed && character !== "," && character !== "\n" && character !== "\r") {
      throw new StudentCsvError("CSV contains text after a quoted field.");
    }
    if (quoted) {
      if (character === '"' && source[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        quoted = false;
        quoteClosed = true;
      } else {
        field += character;
      }
    } else if (character === ",") {
      record.push(field);
      field = "";
      quoteClosed = false;
    } else if (character === "\n" || character === "\r") {
      record.push(field);
      if (record.some((value) => value.trim())) records.push(record);
      record = [];
      field = "";
      quoteClosed = false;
      if (character === "\r" && source[index + 1] === "\n") index += 1;
    } else if (character === '"' && field.length === 0) {
      quoted = true;
    } else if (character === '"') {
      throw new StudentCsvError("CSV contains a quote in an invalid position.");
    } else {
      field += character;
    }
  }

  if (quoted) throw new StudentCsvError("CSV contains an unclosed quoted field.");
  record.push(field);
  if (record.some((value) => value.trim())) records.push(record);
  if (records.length < 2) throw new StudentCsvError("CSV must include a header and at least one student row.");

  const headers = records[0].map((header) => header.trim());
  const normalizedHeaders = headers.map((header) => header.toLowerCase());
  if (normalizedHeaders.some((header) => !header || !csvFields.has(header))) {
    throw new StudentCsvError("CSV contains an empty or unsupported column name.");
  }
  if (new Set(normalizedHeaders).size !== normalizedHeaders.length) {
    throw new StudentCsvError("CSV column names must be unique.");
  }
  for (const requiredField of requiredFields) {
    if (!normalizedHeaders.includes(requiredField.toLowerCase())) {
      throw new StudentCsvError(`CSV is missing the required ${requiredField} column.`);
    }
  }

  const dataRows = records.slice(1);
  if (dataRows.length > 100) throw new StudentCsvError("Import up to 100 students per CSV file.");

  return dataRows.map((values, index) => {
    if (values.length > headers.length) {
      throw new StudentCsvError(`CSV row ${index + 2} has more values than the header.`);
    }
    const paddedValues = [...values, ...Array(headers.length - values.length).fill("")];
    return Object.fromEntries(
      normalizedHeaders.map((header, fieldIndex) => [
        canonicalCsvFields.get(header),
        paddedValues[fieldIndex],
      ]),
    );
  });
}
