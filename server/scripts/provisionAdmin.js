import { createInterface } from "node:readline";
import mongoose from "mongoose";
import dotenv from "dotenv";
import Admin from "../models/Admin.js";
import { hashPassword } from "../lib/studentAuth.js";
import { promptSecret, promptText } from "./terminalPrompt.js";

dotenv.config();

async function provisionAdmin() {
  if (!process.env.MONGODB_URI) {
    throw new Error("Set MONGODB_URI in server/.env before provisioning admin accounts.");
  }

  const prompts = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const fullName = await promptText(prompts, "Admin full name: ");
    const email = await promptText(prompts, "Admin email: ");
    prompts.close();

    const password = await promptSecret("Admin password (12+ characters): ");
    if (password.length < 12 || password.length > 128) {
      throw new Error("The admin password must be between 12 and 128 characters.");
    }

    await mongoose.connect(process.env.MONGODB_URI);
    await Admin.createIndexes();
    await Admin.create({
      fullName,
      email: email.trim().toLowerCase(),
      passwordHash: await hashPassword(password),
    });
    console.log("Admin account created. No admin credentials were printed.");
  } finally {
    prompts.close();
    await mongoose.disconnect();
  }
}

provisionAdmin().catch((error) => {
  console.error(`Admin provisioning failed: ${error.message}`);
  process.exitCode = 1;
});
