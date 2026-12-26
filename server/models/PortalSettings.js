import mongoose from "mongoose";

const portalSettingsSchema = new mongoose.Schema(
  {
    _id: { type: String, default: "default" },
    idCardSealData: {
      type: Buffer,
      select: false,
      validate: {
        validator: (value) => !value || value.length <= 2 * 1024 * 1024,
        message: "ID card seal image must be 2 MB or smaller.",
      },
    },
    idCardSealContentType: {
      type: String,
      enum: ["", "image/jpeg", "image/png", "image/webp"],
      default: "",
    },
  },
  { timestamps: true, versionKey: false },
);

export default mongoose.model("PortalSettings", portalSettingsSchema);
