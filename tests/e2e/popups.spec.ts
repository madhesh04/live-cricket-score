import { test, expect, type Fake } from "./fake-backend";

const finishedTournamentMatch = (fake: Fake) => {
  [1, 4, 0, 2, 6, 1].forEach((runs, i) => fake.addBall({ runs, ball_number: i + 1 }));
  fake.addBall({ innings: 2, runs: 2, striker_id: "B1", non_striker_id: "B2", bowler_id: "A1" });
  Object.assign(fake.match, { current_innings: 2, status: "completed", result: "won", winner_team_id: "t1", tournament_id: "c1" });
  fake.db.tournaments.push({ id: "c1", name: "College Cup", format: "league", status: "active", overs_per_match: 2, win_points: 2, tie_points: 1, loss_points: 0, no_result_points: 1, created_at: new Date().toISOString() });
  fake.db.tournament_teams.push({ id: "tt1", tournament_id: "c1", team_id: "t1" }, { id: "tt2", tournament_id: "c1", team_id: "t2" });
};

test("the match summary fits a phone", async ({ page, fake }) => {
  finishedTournamentMatch(fake);
  await page.goto("/admin");
  await page.getByRole("button", { name: /View Details/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "PDF" })).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole("tab", { name: "2nd Innings" })).toBeInViewport({ ratio: 1 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/shots/match-summary.png" });
});

test("the points table shows points and net run rate on a phone", async ({ page, fake }) => {
  finishedTournamentMatch(fake);
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Tournaments" }).click();
  await page.getByRole("button", { name: /View|Manage/ }).first().click();
  await expect(page.getByRole("columnheader", { name: "Pts" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("columnheader", { name: "NRR" })).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: "test-results/shots/points-table.png" });
});

test("the break screen hides the page behind it", async ({ page, fake }) => {
  Object.assign(fake.match, { is_break_active: true, break_started_at: new Date().toISOString(), break_duration_seconds: 300 });
  await page.goto("/live/m1");
  const screen = page.getByText("Break Time", { exact: false }).locator("xpath=ancestor::div[contains(@class,'z-40')]");
  await expect(screen).toBeVisible();
  // A solid colour under the gradient, so nothing shows through.
  await expect(screen).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});

test("Excel and PDF downloads still work on the website", async ({ page, fake }) => {
  finishedTournamentMatch(fake);
  await page.goto("/admin");
  await page.getByRole("button", { name: /View Details/ }).click();
  for (const [button, extension] of [["Excel", ".xlsx"], ["PDF", ".pdf"]]) {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("dialog").getByRole("button", { name: button }).click(),
    ]);
    expect(download.suggestedFilename()).toContain(extension);
  }
});
