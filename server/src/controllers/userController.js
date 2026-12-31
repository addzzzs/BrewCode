import bcrypt from "bcrypt";
import User from "../models/User.js";

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    role: user.role,
    isActive: user.isActive,
  };
}

export async function listUsers(_request, response) {
  const users = await User.find().sort({ createdAt: -1 });
  response.json({ users: users.map(publicUser) });
}

export async function createUser(request, response) {
  const name = typeof request.body.name === "string" ? request.body.name.trim() : "";
  const username = typeof request.body.username === "string"
    ? request.body.username.trim().toLowerCase()
    : "";
  const password = typeof request.body.password === "string"
    ? request.body.password
    : "";
  const role = request.body.role;

  if (!name || !username || !password || !["admin", "cashier", "barista"].includes(role)) {
    return response.status(400).json({
      message: "Name, username, password and a valid role are required.",
    });
  }
  if (password.length < 8) {
    return response.status(400).json({ message: "Password must be at least 8 characters." });
  }

  const existing = await User.findOne({ username });
  if (existing) {
    return response.status(409).json({ message: "Username is already in use." });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, username, passwordHash, role, isActive: true });
  response.status(201).json({ user: publicUser(user) });
}

export async function setUserActive(request, response) {
  const isActive = request.body.isActive;
  if (typeof isActive !== "boolean") {
    return response.status(400).json({ message: "isActive must be true or false." });
  }

  const user = await User.findByIdAndUpdate(
    request.params.id,
    { isActive },
    { returnDocument: "after", runValidators: true },
  );
  if (!user) {
    return response.status(404).json({ message: "User not found." });
  }

  response.json({ user: publicUser(user) });
}
