
import "dotenv/config";
import mongoose from "mongoose";

import app from "./src/app.js";
import connectDB from "./src/config/db.js";
import validateEnv from "./src/config/env.js";

const PORT = Number(process.env.PORT) || 5000;

let server;
let isShuttingDown = false;

const shutdown = async (signal) => {
  if (isShuttingDown) {
    return;
  }

  isShuttingDown = true;

  console.log(`\n${signal} received. Starting graceful shutdown...`);

  try {
    // Close HTTP server first
    if (server) {
      await new Promise((resolve, reject) => {
        server.close((error) => {
          if (error && error.code !== "ERR_SERVER_NOT_RUNNING") {
            reject(error);
          } else {
            resolve();
          }
        });
      });

      console.log("HTTP server closed successfully");
    }

    // Close MongoDB connection
    await mongoose.disconnect();

    console.log("MongoDB connection closed successfully");
    console.log("Graceful shutdown completed");

    process.exit(0);
  } catch (error) {
    console.error("Graceful shutdown failed:", error.message);
    process.exit(1);
  }
};

const startServer = async () => {
  try {
    // Validate environment variables
    validateEnv();

    console.log("Environment variables validated successfully");

    // Connect to MongoDB
    await connectDB();

    // Start Express server
    server = app.listen(PORT);

    // Handle server startup errors
    server.on("error", async (error) => {
      console.error("HTTP server error:", error.message);

      if (error.code === "EADDRINUSE") {
        console.error(`Port ${PORT} is already in use.`);
      }

      await mongoose.disconnect().catch(() => {});
      process.exit(1);
    });

    server.on("listening", () => {
      console.log("----------------------------------");
      console.log("VELoop Wallet Backend Started");
      console.log(`Port: ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV || "development"}`);
      console.log(`Health: http://localhost:${PORT}/api/health`);
      console.log("----------------------------------");
    });

    // Handle graceful shutdown signals
    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));

  } catch (error) {
    console.error("Server startup failed:", error.message);

    await mongoose.disconnect().catch(() => {});

    process.exit(1);
  }
};

startServer();
