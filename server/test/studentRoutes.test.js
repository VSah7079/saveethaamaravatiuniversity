import assert from "node:assert/strict";
import test from "node:test";
import { app } from "../index.js";

test("student endpoints fail closed while MongoDB is unavailable", async (context) => {
  const server = app.listen(0);
  context.after(() => new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  }));
  await new Promise((resolve) => server.once("listening", resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const profileResponse = await fetch(`${baseUrl}/api/students/me`);
  assert.equal(profileResponse.status, 503);
  assert.deepEqual(await profileResponse.json(), {
    message: "Student services are temporarily unavailable.",
  });

  const loginResponse = await fetch(`${baseUrl}/api/auth/student/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://127.0.0.1:5173",
    },
    body: JSON.stringify({ email: "student@example.com", password: "example-password" }),
  });
  assert.equal(loginResponse.status, 503);
  assert.deepEqual(await loginResponse.json(), {
    message: "Student sign-in is temporarily unavailable.",
  });

  const rejectedOriginResponse = await fetch(`${baseUrl}/api/auth/student/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "https://not-our-site.example",
    },
    body: JSON.stringify({ email: "student@example.com", password: "example-password" }),
  });
  assert.equal(rejectedOriginResponse.status, 403);

  const adminLoginResponse = await fetch(`${baseUrl}/api/auth/admin/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Origin: "http://127.0.0.1:5173",
    },
    body: JSON.stringify({ email: "admin@example.com", password: "example-password" }),
  });
  assert.equal(adminLoginResponse.status, 503);

  const adminRecordsResponse = await fetch(`${baseUrl}/api/admin/students`);
  assert.equal(adminRecordsResponse.status, 503);
});
