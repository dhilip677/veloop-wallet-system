
# VELoop Wallet Backend API Documentation

## 1. Project Overview

VELoop Wallet is a backend wallet and payout management system built using Node.js, Express.js, MongoDB, and Mongoose.

It supports user authentication, wallet management, transactions, rewards, payout requests, admin operations, and audit logging.

## 2. Base URL

```text
http://localhost:5000/api
```

## 3. Authentication

Protected endpoints require a valid JWT access token.

Include the token in the request header:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

### Access Levels

- Public: No authentication required.
- User: Authenticated user access required.
- Admin: Authenticated admin access required.

Admin endpoints require an account with the ADMIN role.

---

## 4. Health Check API

| Method | Endpoint | Access |
|---|---|---|
| GET | `/health` | Public |

Checks whether the backend server is running.

---

## 5. Authentication APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | `/auth/register` | Public |
| POST | `/auth/login` | Public |

### Register User

```http
POST /auth/register
```

Creates a new user account.

### Login User

```http
POST /auth/login
```

Authenticates a user and returns an access token.

---

## 6. User Profile APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | `/users/profile` | User |
| PATCH | `/users/profile` | User |

### Get Profile

```http
GET /users/profile
```

Retrieves the authenticated user's profile.

### Update Profile

```http
PATCH /users/profile
```

Updates the authenticated user's profile information.

---

## 7. Password APIs

| Method | Endpoint | Access |
|---|---|---|
| PATCH | `/auth/password/change` | User |

### Change Password

```http
PATCH /auth/password/change
```

Allows an authenticated user to change their password.

---

## 8. Wallet APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | `/wallet` | User |
| GET | `/wallet/summary` | User |
| POST | `/wallet/credit` | Admin |
| POST | `/wallet/debit` | Admin |

### Get Wallet

```http
GET /wallet
```

Retrieves the authenticated user's wallet balance and details.

### Get Wallet Summary

```http
GET /wallet/summary
```

Retrieves wallet summary information.

### Credit Wallet

```http
POST /wallet/credit
```

Allows an admin to credit a wallet.

### Debit Wallet

```http
POST /wallet/debit
```

Allows an admin to debit a wallet.

---

## 9. Transaction APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | `/transactions` | User |
| GET | `/transactions/:transactionId` | User |

### Get Transactions

```http
GET /transactions
```

Retrieves the authenticated user's transaction history.

### Get Transaction Details

```http
GET /transactions/:transactionId
```

Retrieves details of a specific transaction.

---

## 10. Payout APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | `/payouts` | User |
| GET | `/payouts/my` | User |
| GET | `/payouts` | Admin |
| PATCH | `/payouts/:payoutId/status` | Admin |

### 10.1 Create Payout Request

```http
POST /payouts
```

Example request:

```json
{
  "currency": "VE",
  "amount": 5,
  "paymentMethod": "UPI",
  "paymentDetails": {
    "upiId": "user@upi"
  },
  "idempotencyKey": "unique-request-key-123"
}
```

Creates a payout request and reserves the requested amount from the user's wallet.

The idempotency key prevents duplicate payout processing for the same request.

Reusing the same key with different payout details returns a conflict error.

### 10.2 Get My Payouts

```http
GET /payouts/my
```

Retrieves the authenticated user's payout history.

### 10.3 Get All Payouts

```http
GET /payouts
```

Admin endpoint to retrieve payout records.

### 10.4 Update Payout Status

```http
PATCH /payouts/:payoutId/status
```

Example request:

```json
{
  "status": "APPROVED"
}
```

For rejection, a failure reason can also be provided:

```json
{
  "status": "REJECTED",
  "failureReason": "Payout request rejected"
}
```

### Supported Payout Statuses

- PENDING
- APPROVED
- PROCESSING
- COMPLETED
- REJECTED
- FAILED

### Supported Payout Status Transitions

The payout status can be updated only through the following transitions:

- `PENDING` → `APPROVED`, `REJECTED`
- `APPROVED` → `PROCESSING`, `REJECTED`
- `PROCESSING` → `COMPLETED`, `FAILED`
- `COMPLETED` → No further transitions
- `REJECTED` → No further transitions
- `FAILED` → No further transitions

### Automatic Payout Refund

When a payout is marked as `REJECTED` or `FAILED`:

- The payout amount is automatically refunded to the user's wallet.
- The wallet balance is updated.
- A corresponding `CREDIT` transaction is created.
- The refund transaction description is `Payout refund`.

---

## 11. Reward APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | `/rewards/:userId/credit` | Admin |

### Credit User Reward

```http
POST /rewards/:userId/credit
```

Example request:

```json
{
  "currency": "VE",
  "amount": 10,
  "rewardReason": "New user initial reward credit"
}
```

Allows an admin to credit reward points to a user's wallet.

---

## 12. Admin Wallet APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | `/admin/wallets` | Admin |
| PATCH | `/admin/wallets/:userId/freeze` | Admin |
| PATCH | `/admin/wallets/:userId/unfreeze` | Admin |

### Get All Wallets

```http
GET /admin/wallets
```

Retrieves wallet records for administrative purposes.

### Freeze Wallet

```http
PATCH /admin/wallets/:userId/freeze
```

Example request:

```json
{
  "reason": "Administrative review"
}
```

Prevents wallet operations that are restricted for frozen wallets.

### Unfreeze Wallet

```http
PATCH /admin/wallets/:userId/unfreeze
```

Example request:

```json
{
  "reason": "Review completed"
}
```

Restores wallet operations after administrative review.

---

## 13. Admin Dashboard API

| Method | Endpoint | Access |
|---|---|---|
| GET | `/admin/dashboard` | Admin |

### Get Dashboard Summary

```http
GET /admin/dashboard
```

Retrieves administrative dashboard information, including user, wallet, transaction, and payout statistics.

---

## 14. Audit APIs

| Method | Endpoint | Access |
|---|---|---|
| GET | `/audit-logs` | Admin |

### Get Audit Logs

```http
GET /audit-logs
```

Retrieves administrative and system audit records.

---

## 15. Response Format

### Success Response

```json
{
  "success": true,
  "message": "Request successful",
  "data": {}
}
```

### Error Response

```json
{
  "success": false,
  "message": "Request failed"
}
```

Actual response messages and data depend on the API operation.

---

## 16. Security Features

- JWT authentication
- Password hashing
- Zod request validation
- Helmet security headers
- API rate limiting
- Role-based admin authorization
- Atomic wallet balance updates
- MongoDB transaction support
- Payout idempotency protection
- Concurrent request protection
- Automatic payout refunds
- Centralized error handling
- Audit logging

---

## 17. Testing

### Run Test Command

```bash
npm test
```

Note: The current Node.js test command may report zero discovered automated tests. The concurrency scripts below are separate manual test scripts.

### Run Reward Concurrency Test

```bash
node src/scripts/rewardConcurrencyTest.js
```

### Run Payout Concurrency Test

```bash
node src/scripts/payoutConcurrencyTest.js
```

### Run Payout Idempotency Concurrency Test

```bash
node src/scripts/payoutIdempotencyConcurrencyTest.js
```

These scripts are used to verify concurrent reward credits, payout requests, and idempotent payout processing.

---

## 18. Technology Stack

- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- Zod
- Postman

---

## 19. Project Status

The backend includes:

- User registration and authentication
- User profile management
- Wallet creation and balance management
- Credit and debit transactions
- Reward credit functionality
- Payout request management
- Payout status management
- Automatic payout refunds
- Admin wallet management
- Wallet freeze and unfreeze
- Admin dashboard
- Audit logging
- Concurrency and idempotency test scripts