import mongoose from "mongoose";

const loginAttemptSchema = new mongoose.Schema(
  {
    _id: { type: String, required: true },
    attempts: { type: Number, required: true, default: 0 },
    windowStartedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
  },
  { versionKey: false },
);

loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("LoginAttempt", loginAttemptSchema);
