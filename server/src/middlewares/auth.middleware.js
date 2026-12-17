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

  const token = header.slice(7).trim();
  if (!token) {
    return next(
      new AppError("Token de autenticación requerido", 401, "UNAUTHORIZED"),
    );
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return next(
      new AppError(
        "Error de configuración de autenticación",
        500,
        "CONFIG_ERROR",
      ),
    );
  }

  try {
    const payload = jwt.verify(token, secret, { algorithms: ["HS256"] });
    if (!payload?.sub) {
      return next(new AppError("Token no válido", 401, "INVALID_TOKEN"));
    }

    req.user = {
      id: payload.sub,
      role:
        typeof payload.role === "string" ? payload.role.toLowerCase() : null,
    };
    return next();
  } catch (err) {
    return next(
      new AppError(
        err?.name === "TokenExpiredError"
          ? "La sesión ha caducado"
          : "Token no válido",
        401,
        "INVALID_TOKEN",
      ),
    );
  }
}

export function requireRole(...roles) {
  const allowedRoles = roles.map((r) => String(r).toLowerCase());
  return (req, _res, next) => {
    if (!req.user || !req.user.role || !allowedRoles.includes(req.user.role)) {
      return next(new AppError("Permisos insuficientes", 403, "FORBIDDEN"));
    }
    return next();
  };
}
