import mongoose from "mongoose";

const HEX_COLOR_PATTERN = /^#[\da-fA-F]{6}$/;

const settingsSchema = new mongoose.Schema({
  _id: { type: String, default: "menu" },
  primaryColor: {
    type: String,
    required: true,
    default: "#35251f",
    match: HEX_COLOR_PATTERN,
  },
  accentColor: {
    type: String,
    required: true,
    default: "#b96f43",
    match: HEX_COLOR_PATTERN,
  },
  textColor: {
    type: String,
    required: true,
    default: "#302722",
    match: HEX_COLOR_PATTERN,
  },
  backgroundColor: {
    type: String,
    required: true,
    default: "#f7f3ed",
    match: HEX_COLOR_PATTERN,
  },
  backgroundImage: { type: String, default: "" },
}, { timestamps: true });

export default mongoose.model("Settings", settingsSchema);
