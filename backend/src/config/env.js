
const requiredEnvVariables = [
  "MONGO_URI",
  "JWT_SECRET",
];

const validateEnv = () => {
  // Check required environment variables
  const missingVariables = requiredEnvVariables.filter(
    (variable) => !process.env[variable]?.trim()
  );

  if (missingVariables.length > 0) {
    throw new Error(
      `Missing environment variables: ${missingVariables.join(", ")}`
    );
  }

  // Validate JWT secret
  if (process.env.JWT_SECRET.length < 32) {
    throw new Error(
      "JWT_SECRET must contain at least 32 characters."
    );
  }

  // Validate NODE_ENV
  const allowedEnvironments = [
    "development",
    "production",
    "test",
  ];

  const nodeEnv = process.env.NODE_ENV || "development";

  if (!allowedEnvironments.includes(nodeEnv)) {
    throw new Error("Invalid NODE_ENV value.");
  }

  // Require CLIENT_URL in production
  if (
    nodeEnv === "production" &&
    !process.env.CLIENT_URL?.trim()
  ) {
    throw new Error(
      "CLIENT_URL is required in production."
    );
  }

  // Validate PORT
  if (process.env.PORT) {
    const port = Number(process.env.PORT);

    if (
      !Number.isInteger(port) ||
      port < 1 ||
      port > 65535
    ) {
      throw new Error("PORT must be a valid port number.");
    }
  }
};

export default validateEnv;
