
# VELoop Rewards Wallet & Payout Backend

A secure REST API backend for managing user wallets, reward credits, financial transactions, and payout requests. Built with Node.js, Express.js, MongoDB, and JWT authentication.

## 1. Technology Stack

- Node.js
- Express.js 5
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Zod
- Helmet
- Express Rate Limit

## 2. Features

### Authentication & User Management
- User registration and login
- JWT-based authentication
- Secure password hashing
- User profile management
- Password change functionality
- Active account verification

### Wallet Management
- Multiple currency support
- Wallet balance management
- Credit and debit operations
- Wallet freeze and unfreeze
- Atomic balance updates
- Transaction history

### Rewards & Payouts
- Admin-managed reward credits
- Payout option management
- Multiple payout methods
- Payout request creation
- Payout status tracking
- Automatic refund handling for rejected or failed payouts
- Idempotency protection
- Concurrent request handling

### Administration
- Admin dashboard
- Wallet administration
- Audit logging
- Transaction monitoring
- Payout management

### Security
- JWT authentication and authorization
- Role-based access control
- Password hashing
- Zod request validation
- Helmet security headers
- API rate limiting
- Centralized error handling

## 3. Project Structure

```text
backend/
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   │   └── tests/
│   ├── seed/
│   ├── services/
│   ├── utils/
│   ├── validators/
│   └── app.js
├── .env
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── server.js
└── README.md
```

## 4. Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB database (MongoDB Atlas or a compatible MongoDB deployment)
- Postman for API testing

MongoDB transactions require a transaction-capable MongoDB deployment, such as an Atlas replica set.

## 5. Installation

Clone the repository:

```bash
git clone YOUR_REPOSITORY_URL
```

Navigate to the backend directory:

```bash
cd backend
```

Install dependencies:

```bash
npm install
```

## 6. Environment Configuration

Create a `.env` file inside the backend directory.

Configure the required environment variables:

```env
PORT=5000
NODE_ENV=development

MONGO_URI=your_mongodb_connection_string

JWT_SECRET=your_secure_random_secret_at_least_32_characters
JWT_EXPIRES_IN=1d

CLIENT_URL=http://localhost:5173

ADMIN_NAME=Your Admin Name
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=your_secure_admin_password
```

### Environment Variable Description

| Variable | Description |
|---|---|
| PORT | Backend server port |
| NODE_ENV | Application environment |
| MONGO_URI | Main MongoDB connection |
| JWT_SECRET | JWT signing secret |
| JWT_EXPIRES_IN | JWT expiration duration |
| CLIENT_URL | Allowed frontend origin |
| ADMIN_NAME | Initial admin name |
| ADMIN_EMAIL | Initial admin email |
| ADMIN_PASSWORD | Initial admin password |

**Important:**
- Never commit `.env` to Git.
- Never expose database credentials, JWT secrets, or admin passwords.
- Use strong, unique secrets.
- Configure the actual frontend URL in production.
- Keep `.env.example` free of real credentials.
- Configure `TEST_MONGO_URI` separately when running automated tests.

## 7. Create Admin Account

Configure `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `.env`.

Run the admin creation script from the backend directory:

```bash
node src/scripts/createAdmin.js
```

The script creates an administrator account and its associated wallet in the main database.

Do not run it again if the admin account already exists.

## 8. Run the Application

### Development Mode

```bash
npm run dev
```

### Production Mode

```bash
npm start
```

The backend runs on:

```text
http://localhost:5000
```

### Health Check

```http
GET http://localhost:5000/api/health
```

Expected response:

```json
{
  "success": true,
  "message": "VELoop Wallet API is running"
}
```

## 9. API Modules and Endpoints

All API endpoints use the `/api` base path.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a user |
| POST | `/api/auth/login` | User login |
| PATCH | `/api/auth/password/change` | Change password |

### User Profile

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/profile` | Get user profile |
| PATCH | `/api/users/profile` | Update user profile |

### Wallet

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/wallet` | Get wallet |
| POST | `/api/wallet/credit` | Credit wallet |
| POST | `/api/wallet/debit` | Debit wallet |
| GET | `/api/wallet/summary` | Get wallet summary |

### Transactions

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/transactions` | Get transaction history |
| GET | `/api/transactions/:transactionId` | Get transaction details |

### Rewards

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/rewards/my` | Get reward history |
| POST | `/api/rewards/:userId/credit` | Credit user rewards |

### Payout Options

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/payout/options` | Get active payout options |

The payout options API provides active payout options configured by the backend.

Supported payout methods:

- UPI
- PayPal
- Amazon Gift Card
- Google Play Gift Card

Available options depend on the configured payout records.

### Payouts

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/payouts` | Create payout request |
| GET | `/api/payouts/my` | Get personal payout history |
| GET | `/api/payouts` | Admin payout listing |
| PATCH | `/api/payouts/:payoutId/status` | Update payout status |

### Administration

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/dashboard` | Admin dashboard statistics |
| GET | `/api/admin/wallets` | List wallets |
| PATCH | `/api/admin/wallets/:userId/freeze` | Freeze a wallet |
| PATCH | `/api/admin/wallets/:userId/unfreeze` | Unfreeze a wallet |
| GET | `/api/audit-logs` | View audit logs |

Protected endpoints require a valid JWT Bearer token. Administrative endpoints additionally require the ADMIN role.

### Feedback

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/feedback` | Submit user feedback |

## 10. Automated Testing

Run the complete automated test suite:

```bash
npm test
```

The custom test runner executes the configured test scripts sequentially.

### Individual Test Commands

```bash
npm run test:payout-concurrency
npm run test:payout-idempotency
npm run test:reward-concurrency
npm run test:payout-refund-concurrency

npm run test:wallet-concurrency
npm run test:wallet-debit-concurrency
npm run test:wallet-idempotency
npm run test:wallet-idempotency-conflict

npm run test:wallet-invalid-amount
npm run test:wallet-insufficient-balance
npm run test:wallet-frozen
npm run test:wallet-invalid-input
npm run test:wallet-consistency
npm run test:wallet-rollback
```

### Test Coverage

- Concurrent wallet credits and debits
- Concurrent payout requests
- Payout idempotency
- Reward concurrency
- Duplicate transaction prevention
- Insufficient balance handling
- Invalid amount and input validation
- Frozen wallet restrictions
- Transaction consistency
- Database rollback verification
- Concurrent payout refund protection

### Latest Test Results

```text
======================================
TEST SUITE SUMMARY
======================================
Total Tests : 15
Passed      : 15
Failed      : 0
======================================
```

**Test Result: ALL TESTS PASSED**

### Test Database Safety

Automated tests use a separate test database configured through `TEST_MONGO_URI`.

- Keep the test database separate from the main `MONGO_URI` database.
- Test scripts modify wallet balances and create test records.
- Do not run test scripts against the production database.
- Verify the test database connection before executing tests.

## 11. API Response Format

### Successful Response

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

HTTP status codes are used to indicate the result of API requests.

## 12. Production Deployment Checklist

Before deploying:

- Configure production MongoDB connection.
- Set a strong JWT secret.
- Set `NODE_ENV=production`.
- Configure the production `CLIENT_URL`.
- Keep `.env` out of version control.
- Verify database transaction support.
- Run the automated test suite.
- Verify API authentication and authorization.
- Verify payout option configuration.
- Configure appropriate hosting and monitoring.

## 13. Project Status

The backend includes the core wallet, rewards, payouts, authentication, administration, and transaction management modules.

The automated test suite has successfully completed all 15 tests, with 15 passed and 0 failed.

Further API integration review, final security verification, deployment configuration, and frontend integration should be verified before production release.

---

**Project:** VELoop Rewards Wallet & Payout Backend  
**Version:** 1.0.0  
**Status:** Backend development and core automated testing completed.
