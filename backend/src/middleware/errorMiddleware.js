
const notFoundMiddleware = (req, res, next) => {
  return res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

const errorMiddleware = (err, req, res, next) => {
  console.error("Backend Error:", err);

  const isProduction = process.env.NODE_ENV === "production";

  // Handle duplicate MongoDB records
  if (err.code === 11000) {
    return res.status(409).json({
      success: false,
      message: "Duplicate record already exists",
    });
  }

  // Handle invalid MongoDB ObjectId
  if (err.name === "CastError") {
    return res.status(400).json({
      success: false,
      message: "Invalid resource ID",
    });
  }

  // Handle MongoDB validation errors
  if (err.name === "ValidationError") {
    return res.status(400).json({
      success: false,
      message: isProduction
        ? "Validation failed"
        : err.message,
    });
  }

  const statusCode =
    Number.isInteger(err.statusCode) &&
    err.statusCode >= 400 &&
    err.statusCode <= 599
      ? err.statusCode
      : 500;

  return res.status(statusCode).json({
    success: false,
    message: isProduction
      ? "Internal server error"
      : err.message || "Something went wrong",
  });
};

export {
  notFoundMiddleware,
  errorMiddleware,
};
