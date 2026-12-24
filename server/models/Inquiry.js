import mongoose from "mongoose";

const inquirySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    phone: { type: String, required: true, trim: true, minlength: 7, maxlength: 20 },
    program: { type: String, required: true, trim: true, maxlength: 120 },
  },
  { timestamps: true },
);

export default mongoose.model("Inquiry", inquirySchema);
