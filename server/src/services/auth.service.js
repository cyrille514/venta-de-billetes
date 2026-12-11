import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../config/db.js";

export class AppError extends Error {
  constructor(message, statusCode = 400, code = "BAD_REQUEST") {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

export async function registerUser({ fullName, email, password }) {
  const [existing] = await pool.execute(
    "SELECT id FROM users WHERE email = ? LIMIT 1",
    [email],
  );
  if (existing.length > 0) {
    throw new AppError(
      "Ya existe una cuenta con ese correo",
      409,
      "EMAIL_EXISTS",
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const [result] = await pool.execute(
    `INSERT INTO users (email, full_name, password_hash, role)
     VALUES (?, ?, ?, 'passenger')`,
    [email, fullName, passwordHash],
  );

  const user = { id: result.insertId, email, fullName, role: "passenger" };
  return { user, token: signToken(user) };
}

export async function loginUser({ email, password }) {
  const [rows] = await pool.execute(
    "SELECT id, email, full_name, password_hash, role FROM users WHERE email = ? LIMIT 1",
    [email],
  );
  if (rows.length === 0) {
    throw new AppError("Credenciales inválidas", 401, "INVALID_CREDENTIALS");
  }

  const dbUser = rows[0];
  const valid = await bcrypt.compare(password, dbUser.password_hash);
  if (!valid) {
    throw new AppError("Credenciales inválidas", 401, "INVALID_CREDENTIALS");
  }

  const user = {
    id: dbUser.id,
    email: dbUser.email,
    fullName: dbUser.full_name,
    role: dbUser.role,
  };
  return { user, token: signToken(user) };
}

export async function getUserById(userId) {
  const [rows] = await pool.execute(
    "SELECT id, email, full_name, role, created_at FROM users WHERE id = ? LIMIT 1",
    [userId],
  );
  if (rows.length === 0) {
    throw new AppError("Usuario no encontrado", 404, "USER_NOT_FOUND");
  }
  const u = rows[0];
  return {
    id: u.id,
    email: u.email,
    fullName: u.full_name,
    role: u.role,
    createdAt: u.created_at,
  };
}
