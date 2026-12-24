import { test, expect, names } from "./fake-backend";
import { scorer } from "./scorer";

const pair = (a: string, b: string) => [names[a], names[b]];

test("strike, double taps and undo", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");

  await s.extras("No Ball");
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(1);
  await expect.poll(s.onStrike).toEqual(pair("A1", "A2"));

  await s.save.dblclick();
  await expect.poll(() => fake.balls.length).toBe(2);
  await page.waitForTimeout(500);
  expect(fake.balls.length).toBe(2);

  await s.runs(1);
  await s.save.click();
  await expect.poll(s.onStrike).toEqual(pair("A2", "A1"));
  await s.undo.click();
  await expect.poll(s.onStrike).toEqual(pair("A1", "A2"));
});

test("a wide carries no bat runs, and a wicket needs a dismissal type", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  await s.runs(4);
  await s.extras("Wide");
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(1);
  expect(fake.balls[0]).toMatchObject({ runs: 0, extras_runs: 1, is_boundary_four: false });

  await page.getByRole("button", { name: "Wicket", exact: true }).click();
  await page.getByRole("combobox", { name: "Who is out" }).click();
  await page.getByRole("option", { name: names.A1 }).click();
  await s.save.click();
  await page.waitForTimeout(500);
  expect(fake.balls.length).toBe(1);
});

test("passing the target ends the match, and undo reopens it", async ({ page, fake }) => {
  fake.match.current_innings = 2;
  fake.addBall({ runs: 3 });
  const s = scorer(page);
  await s.open();
  await s.players("B1", "B2", "A1");
  await s.runs(4);
  await s.save.click();
  await expect.poll(() => fake.match.status).toBe("completed");
  expect(fake.match.winner_team_id).toBe("t2");
  await expect(s.save).toBeDisabled();

  fake.fault.patchMatches = true; // a failed undo must change nothing
  await s.undo.click();
  await page.waitForTimeout(500);
  expect([fake.balls.length, fake.match.status]).toEqual([2, "completed"]);

  fake.fault.patchMatches = false;
  await s.undo.click();
  await expect.poll(() => fake.match.status).toBe("live");
  expect(fake.balls.length).toBe(1);
});

test("undo keeps the replacement batter", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(1);
  await s.wicket("A1");
  await s.save.click();
  await s.newBatter("A3");
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(3);
  await s.undo.click();
  await expect.poll(() => fake.balls.length).toBe(2);
  await page.waitForTimeout(800);
  expect(await s.onStrike()).toEqual(pair("A3", "A2"));
});

test("scoring waits for a reload that failed", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  fake.fault.getBalls = true;
  await s.runs(1);
  await s.save.click();
  await expect(page.getByRole("button", { name: "Reload match" })).toBeVisible();
  await expect(s.save).toBeDisabled();
  fake.fault.getBalls = false;
  await page.getByRole("button", { name: "Reload match" }).click();
  await expect(s.save).toBeEnabled();
  await expect.poll(s.onStrike).toEqual(pair("A2", "A1"));
});

test("undo waits while the result is being saved", async ({ page, fake }) => {
  fake.match.current_innings = 2;
  fake.addBall({ runs: 3 });
  const s = scorer(page);
  await s.open();
  await s.players("B1", "B2", "A1");
  fake.fault.slowMatchPatch = 3000;
  await s.runs(4);
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(2);
  await page.waitForTimeout(800);
  await expect(s.undo).toBeDisabled();
  await expect.poll(() => fake.match.status, { timeout: 10_000 }).toBe("completed");
});

test("the last wicket of an innings can be undone", async ({ page, fake }) => {
  fake.squads(3);
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  await s.wicket("A1");
  await s.save.click();
  await s.newBatter("A3");
  await s.wicket("A3");
  await s.save.click();
  await expect.poll(() => fake.match.current_innings).toBe(2);
  await s.undo.click();
  await expect.poll(() => fake.balls.length).toBe(1);
  await page.waitForTimeout(800);
  expect(fake.match.current_innings).toBe(1);
});

test("a slow older reply does not overwrite newer balls", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  fake.fault.slowPlayers = 6000;
  await page.waitForTimeout(3500);
  await s.save.click();
  await page.waitForTimeout(1000);
  fake.fault.getBalls = true;
  await page.waitForTimeout(5000);
  await expect(page.getByText("0.1 of 2 overs")).toBeVisible();
});

test("crowd audio starts and stops", async ({ page, fake }) => {
  const s = scorer(page);
  await s.open();
  await s.controls();
  const audio = () => page.evaluate(() => (window as unknown as { __audio: string }).__audio);
  await page.getByRole("button", { name: /Play/ }).last().click();
  await expect.poll(audio, { timeout: 10_000 }).toBe("playing");
  await page.getByRole("button", { name: /Stop/ }).click();
  await expect.poll(audio, { timeout: 10_000 }).toBe("silent");
  expect(fake.match.crowd_audio_enabled).toBe(false);
});
