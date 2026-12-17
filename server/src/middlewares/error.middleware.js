// server/src/middlewares/error.middleware.js
export function errorHandler(err, _req, res, next) {
  if (!err) {
    return next();
  }

  if (res.headersSent) {
    return next(err);
  }

  if (err.code === "ER_DUP_ENTRY") {
    return res
      .status(409)
      .json({ error: "Registro duplicado", code: "DUPLICATE_ENTRY" });
  }

  if (err.type === "entity.parse.failed") {
    return res
      .status(400)
      .json({
        error: "JSON no válido en el cuerpo de la petición",
        code: "INVALID_JSON",
      });
  }

  const rawStatus = Number(err.statusCode || err.status);
  const statusCode =
    Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus < 600
      ? rawStatus
      : 500;

  if (statusCode < 500) {
    return res.status(statusCode).json({
      error: err.message || "Solicitud no válida",
      code: err.code || "APP_ERROR",
    });
  }

  console.error(err);
  return res.status(500).json({
    error: "Error interno del servidor",
    code: "INTERNAL_ERROR",
  });
}
