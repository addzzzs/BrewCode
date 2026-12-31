import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "../models/User.js";

dotenv.config({ path: fileURLToPath(new URL("../../../.env", import.meta.url)) });

async function seedAdmin() {
  const name = process.env.ADMIN_NAME;
  const username = process.env.ADMIN_USERNAME?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required.");
  if (!name || !username || !password) {
    throw new Error("ADMIN_NAME, ADMIN_USERNAME and ADMIN_PASSWORD are required.");
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const existing = await User.findOne({ username });
  if (existing) {
    console.log(`Admin already exists: ${username}`);
    await mongoose.disconnect();
    return;
  }

  await User.create({
    name,
    username,
    passwordHash: await bcrypt.hash(password, 12),
    role: "admin",
    isActive: true,
  });
  console.log(`Seeded admin: ${username}`);
  await mongoose.disconnect();
}

seedAdmin().catch(async (error) => {
  console.error(error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
