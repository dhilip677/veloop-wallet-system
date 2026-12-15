
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

import User from "../models/User.js";
import Wallet from "../models/Wallet.js";

// Generate JWT authentication token
const generateToken = (userId, role) => {
  return jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "1d" }
  );
};

// Register new user
export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const session = await mongoose.startSession();

  let user;

  try {
    await session.withTransaction(async () => {
      // Check whether email already exists
      const existingUser = await User.findOne({
        email: normalizedEmail,
      }).session(session);

      if (existingUser) {
        const error = new Error("Email is already registered");
        error.statusCode = 409;
        throw error;
      }

      // Create user
      const [createdUser] = await User.create(
        [
          {
            name,
            email: normalizedEmail,
            password,
          },
        ],
        { session }
      );

      // Create wallet with zero balances
      await Wallet.create(
        [
          {
            user: createdUser._id,
          },
        ],
        { session }
      );

      user = createdUser;
    });

    return {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      token: generateToken(user._id, user.role),
    };
  } catch (error) {
    // Handle concurrent duplicate registrations
    if (error.code === 11000) {
      const duplicateError = new Error(
        "Email is already registered"
      );
      duplicateError.statusCode = 409;
      throw duplicateError;
    }

    throw error;
  } finally {
    await session.endSession();
  }
};

// Login existing user
export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  if (!user || !user.isActive) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    const error = new Error("Invalid email or password");
    error.statusCode = 401;
    throw error;
  }

  return {
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    token: generateToken(user._id, user.role),
  };
};
