// server/src/middlewares/auth.middleware.js
import jwt from "jsonwebtoken";
import { AppError } from "../services/auth.service.js";

export function requireAuth(req, _res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(
      new AppError("Token de autenticación requerido", 401, "UNAUTHORIZED"),
    );
  }
  try {
    const payload = jwt.verify(header.slice(7).trim(), process.env.JWT_SECRET);
    req.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (err) {
    return next(
      new AppError(
        err.name === "TokenExpiredError"
          ? "La sesión ha caducado"
          : "Token no válido",
        401,
        "INVALID_TOKEN",
      ),
    );
  }
}

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new AppError("Permisos insuficientes", 403, "FORBIDDEN"));
    }
    return next();
  };
}
