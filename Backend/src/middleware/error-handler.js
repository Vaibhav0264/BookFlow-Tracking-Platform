import { Prisma } from "../generated/prisma/client.ts";

export function notFoundHandler(req, _res, next) {
  const error = new Error(`Route not found: ${req.method} ${req.path}`);
  error.status = 404;
  next(error);
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = Number(err.status || err.statusCode) || 500;
  let message = status >= 500 ? "Internal server error" : err.message;
  let details;

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      status = 409;
      message = "A record with this unique value already exists";
    } else if (err.code === "P2025") {
      status = 404;
      message = "Record not found";
    }
  }

  if (status >= 500 && process.env.NODE_ENV !== "production") {
    details = err.message;
  }

  console.error(JSON.stringify({
    level: "error",
    method: req.method,
    path: req.originalUrl,
    status,
    message: err.message,
    requestId: req.id,
  }));

  res.status(status).json({
    error: {
      message,
      ...(err.details ? { details: err.details } : {}),
      ...(details ? { debug: details } : {}),
      ...(req.id ? { requestId: req.id } : {}),
    },
  });
}
