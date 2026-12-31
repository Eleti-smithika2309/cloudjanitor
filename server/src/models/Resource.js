import mongoose from "mongoose";
import { computeDaysOverdue, computeState, computeWaste, EMAIL_REGEX } from "../services/calculations.js";

const VALID_TYPES = ["Server", "Database", "Storage", "Other"];

const resourceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      maxlength: [60, "Name must be at most 60 characters."],
    },
    owner: {
      type: String,
      required: [true, "Owner is required."],
      trim: true,
      maxlength: [60, "Owner must be at most 60 characters."],
    },
    ownerEmail: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
      validate: {
        validator: (v) => !v || EMAIL_REGEX.test(v),
        message: "A valid owner email is required.",
      },
    },
    type: {
      type: String,
      required: [true, "Type is required."],
      enum: {
        values: VALID_TYPES,
        message: "Type must be Server, Database, Storage or Other.",
      },
    },
    dailyCost: {
      type: Number,
      required: [true, "Daily cost is required."],
      min: [0, "Daily cost must be 0 or more."],
    },
    expiresOn: {
      type: Date,
      required: [true, "Expiry date is required."],
    },
    removedAt: {
      type: Date,
      default: null,
    },
    lastReminderAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

resourceSchema.virtual("daysOverdue").get(function () {
  return computeDaysOverdue(this.expiresOn, this.removedAt);
});

resourceSchema.virtual("state").get(function () {
  if (this.removedAt) return "removed";
  return this.daysOverdue > 0 ? "overdue" : "active";
});

resourceSchema.virtual("waste").get(function () {
  return this.daysOverdue * this.dailyCost;
});

// Ensure virtuals are included when converting to JSON/object.
resourceSchema.set("toJSON", { virtuals: true });
resourceSchema.set("toObject", { virtuals: true });

export default mongoose.model("Resource", resourceSchema);
