// server/src/controllers/auth.controller.js
import {
  registerUser,
  loginUser,
  getUserById,
} from "../services/auth.service.js";

export const register = async (req, res, next) => {
  try {
    res.status(201).json(await registerUser(req.body));
  } catch (err) {
    next(err);
  }
};

export const login = async (req, res, next) => {
  try {
    res.status(200).json(await loginUser(req.body));
  } catch (err) {
    next(err);
  }
};

export const me = async (req, res, next) => {
  try {
    res.status(200).json({ user: await getUserById(req.user.id) });
  } catch (err) {
    next(err);
  }
};
