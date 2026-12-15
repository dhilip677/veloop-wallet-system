
import AuditLog from "../models/AuditLog.js";

// Create an audit log entry
export const createAuditLog = async ({
  actor = null,
  action,
  entityType,
  entityId = null,
  description = "",
  ipAddress = null,
  userAgent = null,
  metadata = {},
  session = null,
}) => {
  const auditLogData = {
    actor,
    action,
    entityType,
    entityId,
    description,
    ipAddress,
    userAgent,
    metadata,
  };

  const options = session ? { session } : {};

  const [auditLog] = await AuditLog.create(
    [auditLogData],
    options
  );

  return auditLog;
};

// Get audit logs with pagination
export const getAuditLogs = async ({
  page = 1,
  limit = 20,
  entityType,
  action,
  actor,
}) => {
  const currentPage = Number(page);
  const pageSize = Number(limit);

  // Validate page
  if (
    !Number.isSafeInteger(currentPage) ||
    currentPage < 1
  ) {
    const error = new Error("Invalid page number");
    error.statusCode = 400;
    throw error;
  }

  // Validate limit
  if (
    !Number.isSafeInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100
  ) {
    const error = new Error("Invalid page limit");
    error.statusCode = 400;
    throw error;
  }

  // Calculate and validate skip
  const skip = (currentPage - 1) * pageSize;

  if (!Number.isSafeInteger(skip)) {
    const error = new Error("Page number is too large");
    error.statusCode = 400;
    throw error;
  }

  // Build filter
  const filter = {};

  if (entityType) {
    filter.entityType = entityType;
  }

  if (action) {
    filter.action = action;
  }

  if (actor) {
    filter.actor = actor;
  }

  // Fetch logs and total count
  const [logs, totalLogs] = await Promise.all([
    AuditLog.find(filter)
      .populate("actor", "name email")
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),

    AuditLog.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalLogs / pageSize);

  return {
    logs,
    pagination: {
      currentPage,
      pageSize,
      totalLogs,
      totalPages,
    },
  };
};
