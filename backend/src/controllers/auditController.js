
import mongoose from "mongoose";
import { getAuditLogs } from "../services/auditService.js";

const AUDIT_ENTITY_TYPES = [
  "USER",
  "WALLET",
  "TRANSACTION",
  "PAYOUT",
  "SYSTEM",
];

// Get audit logs (Admin only)
export const getAuditLogsController = async (req, res, next) => {
  try {
    const {
      page,
      limit,
      entityType,
      action,
      actor,
    } = req.query;

    // Validate page
    if (
      page !== undefined &&
      (
        typeof page !== "string" ||
        !/^[1-9]\d*$/.test(page) ||
        !Number.isSafeInteger(Number(page))
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Page must be a valid positive integer",
      });
    }

    // Validate limit
    if (
      limit !== undefined &&
      (
        typeof limit !== "string" ||
        !/^[1-9]\d*$/.test(limit) ||
        !Number.isSafeInteger(Number(limit)) ||
        Number(limit) > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Limit must be between 1 and 100",
      });
    }

    // Validate entity type
    if (
      entityType !== undefined &&
      (
        typeof entityType !== "string" ||
        !AUDIT_ENTITY_TYPES.includes(entityType)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid audit entity type",
      });
    }

    // Validate action
    if (
      action !== undefined &&
      (
        typeof action !== "string" ||
        action.trim().length === 0 ||
        action.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Action must contain 1 to 100 characters",
      });
    }

    // Validate actor ID
    if (
      actor !== undefined &&
      (
        typeof actor !== "string" ||
        !mongoose.isValidObjectId(actor)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid actor ID",
      });
    }

    const result = await getAuditLogs({
      page,
      limit,
      entityType,
      action: action?.trim(),
      actor,
    });

    return res.status(200).json({
      success: true,
      message: "Audit logs retrieved successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
