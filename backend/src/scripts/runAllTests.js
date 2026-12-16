
import { spawnSync } from "node:child_process";

const tests = [
  ["Payout Concurrency", "src/scripts/tests/payoutConcurrencyTest.js"],
  ["Payout Idempotency", "src/scripts/tests/payoutIdempotencyConcurrencyTest.js"],
  ["Reward Concurrency", "src/scripts/tests/rewardConcurrencyTest.js"],
  ["Reward Frozen Wallet", "src/scripts/tests/rewardFrozenWalletTest.js"],
  ["Payout Refund Concurrency", "src/scripts/tests/payoutRefundConcurrencyTest.js"],
  ["Wallet Concurrency", "src/scripts/tests/walletConcurrencyTest.js"],
  ["Wallet Debit Concurrency", "src/scripts/tests/walletDebitConcurrencyTest.js"],
  ["Wallet Idempotency", "src/scripts/tests/walletIdempotencyTest.js"],
  ["Wallet Idempotency Conflict", "src/scripts/tests/walletIdempotencyConflictTest.js"],
  ["Wallet Invalid Amount", "src/scripts/tests/walletInvalidAmountTest.js"],
  ["Wallet Insufficient Balance", "src/scripts/tests/walletInsufficientBalanceTest.js"],
  ["Wallet Frozen", "src/scripts/tests/walletFrozenTest.js"],
  ["Wallet Invalid Input", "src/scripts/tests/walletInvalidInputTest.js"],
  ["Wallet Transaction Consistency", "src/scripts/tests/walletTransactionConsistencyTest.js"],
  ["Wallet Rollback", "src/scripts/tests/walletRollbackTest.js"],
];

const results = [];

console.log("\n======================================");
console.log(" VELoop Backend Automated Test Suite");
console.log("======================================\n");

for (const [name, file] of tests) {
  console.log(`\nRunning: ${name}`);
  console.log("--------------------------------------");

  const result = spawnSync(
    process.execPath,
    [file],
    {
      stdio: "inherit",
      env: process.env,
    }
  );

  const passed = result.status === 0 && !result.error;

  results.push({ name, passed });

  console.log(
    passed ? `PASS: ${name}` : `FAIL: ${name}`
  );

  if (result.error) {
    console.error(result.error.message);
  }
}

const passedCount = results.filter((item) => item.passed).length;
const failedCount = results.length - passedCount;

console.log("\n======================================");
console.log(" TEST SUITE SUMMARY");
console.log("======================================");
console.log(`Total Tests : ${results.length}`);
console.log(`Passed      : ${passedCount}`);
console.log(`Failed      : ${failedCount}`);

if (failedCount > 0) {
  console.log("\nFailed Tests:");

  for (const result of results.filter((item) => !item.passed)) {
    console.log(`- ${result.name}`);
  }
}

console.log("======================================\n");

process.exitCode = failedCount === 0 ? 0 : 1;
