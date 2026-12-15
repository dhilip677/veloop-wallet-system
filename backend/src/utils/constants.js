
export const WALLET_CURRENCIES = Object.freeze([
  "VE",
  "SVE",
  "GEM",
  "TOKEN",
  "SPIN",
]);

export const TRANSACTION_TYPES = Object.freeze({
  CREDIT: "CREDIT",
  DEBIT: "DEBIT",
});

export const TRANSACTION_STATUS = Object.freeze({
  PENDING: "PENDING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  REVERSED: "REVERSED",
});

export const USER_ROLES = Object.freeze({
  USER: "USER",
  ADMIN: "ADMIN",
});

export const PAYOUT_STATUS = Object.freeze({
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
  PROCESSING: "PROCESSING",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
});
