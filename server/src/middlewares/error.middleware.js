// server/src/middlewares/error.middleware.js
export function errorHandler(err, _req, res, _next) {
  if (err.code === "ER_DUP_ENTRY") {
    return res
      .status(409)
      .json({ error: "Registro duplicado", code: "DUPLICATE_ENTRY" });
  }
  if (err.statusCode) {
    return res
      .status(err.statusCode)
      .json({ error: err.message, code: err.code || "APP_ERROR" });
  }
  console.error(err);
  return res
    .status(500)
    .json({ error: "Error interno del servidor", code: "INTERNAL_ERROR" });
}
