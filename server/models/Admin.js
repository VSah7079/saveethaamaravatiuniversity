import mongoose from "mongoose";

const adminSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
      match: /^scrypt\$32768\$8\$1\$[a-f0-9]{32}\$[a-f0-9]{128}$/,
    },
    status: { type: String, enum: ["active", "disabled"], default: "active", index: true },
  },
  { timestamps: true },
);

export default mongoose.model("Admin", adminSchema);
