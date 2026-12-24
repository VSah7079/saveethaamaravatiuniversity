import { createInterface } from "node:readline";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Student from "../models/Student.js";
import { hashPassword } from "../lib/studentAuth.js";
import { promptSecret, promptText } from "./terminalPrompt.js";

dotenv.config();

async function provisionStudent() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in server/.env before provisioning student accounts.");
  }

  const prompts = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const student = {
      enrollmentNo: await promptText(prompts, "Enrollment number: "),
      fullName: await promptText(prompts, "Student full name: "),
      email: await promptText(prompts, "Student email: "),
      course: await promptText(prompts, "Course: "),
      stream: await promptText(prompts, "Stream: "),
      fatherName: await promptText(prompts, "Father's name (optional): "),
      motherName: await promptText(prompts, "Mother's name (optional): "),
      phone: await promptText(prompts, "Phone (optional): "),
      address: await promptText(prompts, "Address (optional): "),
      location: await promptText(prompts, "Location (optional): "),
      dateOfBirth: await promptText(prompts, "Date of birth YYYY-MM-DD (optional): "),
      gender: await promptText(prompts, "Gender (optional): "),
      category: await promptText(prompts, "Category (optional): "),
      photoUrl: await promptText(prompts, "Photo URL (optional): "),
    };
    prompts.close();

    const password = await promptSecret("Initial password (12+ characters): ");
    if (password.length < 12 || password.length > 128) {
      throw new Error("The initial password must be between 12 and 128 characters.");
    }

    student.dateOfBirth = student.dateOfBirth
      ? new Date(`${student.dateOfBirth}T00:00:00.000Z`)
      : undefined;
    student.passwordHash = await hashPassword(password);
    student.passwordResetRequired = true;

    await mongoose.connect(process.env.MONGODB_URI);
    await Student.createIndexes();
    await Student.create(student);
    console.log("Student account created. Provide the initial password to the student through a secure channel.");
  } finally {
    prompts.close();
    await mongoose.disconnect();
  }
}

provisionStudent().catch((error) => {
  console.error(`Student provisioning failed: ${error.message}`);
  process.exitCode = 1;
});
