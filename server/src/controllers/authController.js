import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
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

export async function login(request, response) {
  const username = typeof request.body.username === "string"
    ? request.body.username.trim().toLowerCase()
    : "";
  const password = typeof request.body.password === "string"
    ? request.body.password
    : "";

  if (!username || !password) {
    return response.status(400).json({ message: "Username and password are required." });
  }

  const user = await User.findOne({ username }).select("+passwordHash");
  if (!user) {
    return response.status(401).json({ message: "Invalid username or password." });
  }
  if (!user.isActive) {
    return response.status(403).json({ message: "This account is inactive." });
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    return response.status(401).json({ message: "Invalid username or password." });
  }

  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: "8h" },
  );

  return response.json({ token, user: publicUser(user) });
}

export function me(request, response) {
  response.json({ user: publicUser(request.user) });
}
