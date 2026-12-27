import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";

export async function registerUser({ name, email, password }) {
  if (typeof name !== "string" || name.trim().length < 2) {
    throw new AppError(400, "Name must contain at least 2 characters");
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    throw new AppError(400, "A valid email address is required");
  }
  if (typeof password !== "string" || password.length < 10 || password.length > 128) {
    throw new AppError(400, "Password must be between 10 and 128 characters");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (await User.exists({ email: normalizedEmail })) {
    throw new AppError(409, "An account with that email already exists");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name: name.trim(), email: normalizedEmail, passwordHash });
  return { id: user.id, name: user.name, email: user.email };
}

export async function authenticateUser({ email, password }) {
  if (typeof email !== "string" || typeof password !== "string") {
    throw new AppError(400, "Email and password are required");
  }

  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "Email or password is incorrect");
  }

  return { id: user.id, name: user.name, email: user.email };
}
