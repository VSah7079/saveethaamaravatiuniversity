# Saveetha Amaravati University Portal

A university website built with React, Express, Node.js and MongoDB. The layout takes direction from the university's existing portal: a burgundy navigation bar, admissions callouts, a prominent hero, academic pathways, campus information and news.

## Requirements

- Node.js 20.19 or newer
- MongoDB, for storing enquiries, admission applications, student accounts, and sessions

## Run locally

1. Install frontend and API dependencies: `npm install --prefix client` and `npm install --prefix server`
2. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI` to your MongoDB connection string.
3. Start the frontend and API together: `npm run dev --prefix server`
4. Open `http://localhost:5173`

The API listens on port 5000 by default. `GET /api/health` reports API and database connection status. The request-information form submits to `POST /api/inquiries`. The four-step admission form submits a multipart request to `POST /api/applications`, with the JSON form data in the `application` field, an `idProofFile`, an optional `photo`, and optional `qualificationDoc0` through `qualificationDoc4` files for the five qualification rows. Each upload must be a PDF, JPG, PNG, or WebP document (photos must be JPG, PNG, or WebP) no larger than 2 MB; the required ID proof and all optional uploads together are limited to seven files. MongoDB must be connected for these records to be saved.

## Admin and student accounts

There is no public signup and admission applications are not treated as enrolled-student records. Create the first admin account from an interactive terminal with `npm run provision:admin --prefix server`; the password is entered without echo. Admin accounts cannot be created through the public website.

Admins sign in at `/admin/login` and manage records at `/admin/dashboard`. The admin interface creates, edits, searches, paginates, activates, and suspends student records, and can import up to 100 enrolled students from a CSV file (2 MB maximum). Student photos can be uploaded as JPG, PNG, or WebP files up to 2 MB; image bytes are stored in the MongoDB student document and served through authenticated photo endpoints. CSV headers are `enrollmentNo,fullName,email,course,stream`; supported optional columns are `fatherName,motherName,rollNo,academicSession,semester,address,location,phone,dateOfBirth,gender,category,photoUrl`. Add verified exam papers from a student's edit form; each paper has a subject code, subject name, date, and timing. CSV imports do not accept exam schedules. Never put passwords or identity-document numbers in the CSV.

The server generates a unique random temporary password for each new or imported student. It returns these credentials once to the authenticated admin page; download the credentials JSON and deliver it securely, then delete the file after distribution. Temporary passwords must be changed on first login. The plaintext password is never stored in MongoDB. Admin password resets also revoke the student's active sessions and require a password change. Enrollment numbers and student/admin emails are unique MongoDB indexes.

Students use their email as the login ID at `/login`. Successful sign-in creates a random, eight-hour session whose token is stored only as a hash and sent in an HttpOnly, SameSite=Strict cookie. `Secure` is enabled automatically when `NODE_ENV=production`. The dashboard fetches only the signed-in student's profile from `GET /api/students/me`; `POST /api/auth/student/logout` revokes the current session. Admin and student login attempts are rate limited using MongoDB. Do not expose student profile collections publicly or seed the production database with demo data.

For production, set `NODE_ENV=production`, use a private MongoDB deployment with authentication, backups, and network restrictions, serve the site and API over HTTPS on the same site, and set `CLIENT_ORIGIN` to one or more exact browser origins separated by commas. Set `TRUST_PROXY_HOPS` only when the API is behind a trusted reverse proxy. Keep secrets in the deployment environment, never in source control. The application code does not create a hosted MongoDB account or supply production database credentials; the database is created by MongoDB when the first authorized student account is provisioned.
