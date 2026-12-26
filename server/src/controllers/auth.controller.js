// server/src/controllers/auth.controller.js
import {
  registerUser,
  loginUser,
  getUserById,
} from "../services/auth.service.js";

export const register = async (req, res, next) => {
  try {
    const { fullName, email, password } = req.body;
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();
    const result = await registerUser({
      fullName: String(fullName || "").trim(),
      email: normalizedEmail,
      password,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail = String(email || "")
      .trim()
      .toLowerCase();
    const result = await loginUser({ email: normalizedEmail, password });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    const user = await getUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: "Usuario no encontrado" });
    }
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
};
