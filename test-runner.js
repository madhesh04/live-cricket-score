#!/usr/bin/env node

/**
 * Cricket App Test Runner
 *
 * This script runs comprehensive tests on the Cricket Scoring Application
 * Tests include: Authentication, CRUD operations, Real-time updates, UI functionality
 */

import { execSync } from "child_process";
import fs from "fs";
import path from "path";

const APP_URL = "http://localhost:30303";

console.log("🏏 Cricket Scoring App - Test Suite Runner\n");

// Check if Playwright is installed
function checkPlaywright() {
  try {
    execSync("npx playwright --version", { stdio: "pipe" });
    console.log("✅ Playwright is installed");
    return true;
  } catch (error) {
    console.log("❌ Playwright not found. Installing...");
    try {
      execSync("npm install -D @playwright/test", { stdio: "inherit" });
      execSync("npx playwright install", { stdio: "inherit" });
      console.log("✅ Playwright installed successfully");
      return true;
    } catch (installError) {
      console.error("❌ Failed to install Playwright:", installError.message);
      return false;
    }
  }
}

// Check if app is running
function checkAppRunning() {
  try {
    // Works on Windows CMD-style output redirection
    execSync(`curl -f ${APP_URL} > NUL 2>&1`, { stdio: "pipe" });
    console.log(`✅ App is running on ${APP_URL}`);
    return true;
  } catch (error) {
    console.log(`❌ App is not running on ${APP_URL}`);
    console.log("Please start the app with: npm run dev");
    return false;
  }
}

// Run tests
function runTests() {
  console.log("\n🚀 Starting Test Execution...\n");

  try {
    execSync("npx playwright test tests/e2e.spec.ts --headed", {
      stdio: "inherit",
      cwd: process.cwd(),
    });

    console.log("\n🎉 All tests completed successfully!");

    console.log("\n📊 Generating test report...");
    execSync("npx playwright show-report", { stdio: "inherit" });
  } catch (error) {
    console.error("\n❌ Tests failed:", error.message);
    process.exit(1);
  }
}

// Manual test checklist
function showManualChecklist() {
  console.log("\n📋 MANUAL TEST CHECKLIST");
  console.log("========================\n");

  const checklist = [
    "🔐 Authentication & Authorization",
    "  □ Login with admin credentials",
    "  □ Access admin panel",
    "  □ Verify role-based access",
    "",
    "👥 Team & Player Management",
    "  □ Create teams (Mumbai Indians, Chennai Super Kings)",
    "  □ Add players to teams with roles and jersey numbers",
    "  □ Edit team/player information",
    "  □ Delete teams/players (with validation)",
    "",
    "🏆 Tournament Management",
    "  □ Create tournament with different formats",
    "  □ Add teams to tournament",
    "  □ Generate fixtures automatically",
    "  □ Start tournament",
    "  □ View points table",
    "",
    "⚽ Match Management",
    "  □ Create individual matches",
    "  □ Set toss winner and decision",
    "  □ Start match",
    "  □ Navigate to live scoring",
    "",
    "📊 Live Scoring",
    "  □ Select batsmen (striker/non-striker)",
    "  □ Select bowler",
    "  □ Record runs (0,1,2,3,4,6)",
    "  □ Record extras (wide, no-ball, bye, leg-bye)",
    "  □ Record wickets (all types)",
    "  □ Undo last ball",
    "  □ End over",
    "  □ End innings",
    "  □ Complete match",
    "",
    "🔄 Real-time Updates",
    "  □ Open live page in another browser",
    "  □ Record balls in admin panel",
    "  □ Verify live page updates automatically",
    "  □ Check score synchronization",
    "",
    "📺 TV Dashboard",
    "  □ Navigate to /tv/[matchId]",
    "  □ Verify large text and TV-optimized layout",
    "  □ Check auto-refresh functionality",
    "",
    "📈 Points Table & Standings",
    "  □ Complete tournament matches",
    "  □ Verify points calculation",
    "  □ Check Net Run Rate (NRR) calculation",
    "  □ Verify standings order",
    "",
    "🎯 Advanced Features",
    "  □ Super Over functionality",
    "  □ Match summary generation",
    "  □ PDF export",
    "  □ Excel export",
    "  □ AI insights (if configured)",
    "",
    "💾 Data Persistence",
    "  □ Refresh browser",
    "  □ Verify all data persists",
    "  □ Check database consistency",
    "",
    "⚠️ Error Handling",
    "  □ Try creating duplicate teams",
    "  □ Test form validation",
    "  □ Check network error handling",
  ];

  checklist.forEach((item) => console.log(item));

  console.log("\n📝 Test each item and mark as complete (□ → ✅)");
}

// Performance test
function runPerformanceTest() {
  console.log("\n⚡ Running Performance Tests...\n");

  try {
    execSync('npx playwright test --grep "Performance Tests"', {
      stdio: "inherit",
    });
    console.log("✅ Performance tests completed");
  } catch (error) {
    console.error("❌ Performance tests failed:", error.message);
  }
}

// Main execution
function main() {
  const args = process.argv.slice(2);

  if (args.includes("--manual")) {
    showManualChecklist();
    return;
  }

  if (args.includes("--performance")) {
    if (!checkPlaywright()) return;
    if (!checkAppRunning()) return;
    runPerformanceTest();
    return;
  }

  // Full test suite
  if (!checkPlaywright()) return;
  if (!checkAppRunning()) return;

  runTests();
}

// Help text
if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log("Cricket App Test Runner\n");
  console.log("Usage:");
  console.log("  node test-runner.js               # Run full test suite");
  console.log(
    "  node test-runner.js --manual      # Show manual test checklist",
  );
  console.log(
    "  node test-runner.js --performance # Run performance tests only",
  );
  console.log("  node test-runner.js --help        # Show this help");
  console.log(
    `\nMake sure the app is running on ${APP_URL} before running tests.`,
  );
  process.exit(0);
}

main();
