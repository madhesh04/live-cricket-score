import { test, expect } from "./fake-backend";
import { scorer } from "./scorer";

test("the saved message never covers Save ball on a small phone", async ({ page, fake }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const s = scorer(page);
  await s.open();
  await s.players("A1", "A2", "B1");
  await s.save.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().bottom - window.innerHeight + 8));
  await s.save.click();
  await expect.poll(() => fake.balls.length).toBe(1);
  const toast = page.locator("[data-sonner-toast]").first();
  await toast.waitFor();
  await page.waitForTimeout(600);
  const [a, b] = [(await s.save.boundingBox())!, (await toast.boundingBox())!];
  expect(b.y + b.height <= a.y || b.y >= a.y + a.height).toBe(true);
});

for (const [what, tab, table] of [["player", "Players", "players"], ["team", "Teams", "teams"], ["scheduled match", "Matches", "matches"]]) {
  test(`deleting a ${what} asks first`, async ({ page, fake }) => {
    if (table === "teams") fake.db.teams.push({ id: "t3", name: "Salem Stars", short_name: "SLM" });
    if (table === "matches") fake.match.status = "scheduled";
    const before = fake.db[table].length;
    await page.goto("/admin");
    await page.getByRole("tab", { name: tab }).click();
    await page.getByRole("button", { name: /^Delete / }).first().click();
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    expect(fake.db[table].length).toBe(before);
    await page.getByRole("button", { name: /^Delete / }).first().click();
    await dialog.getByRole("button", { name: "Delete", exact: true }).click();
    await expect.poll(() => fake.db[table].length).toBe(before - 1);
  });
}

test("a player with match history is kept, with a plain explanation", async ({ page, fake }) => {
  fake.fault.playerHasHistory = true;
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Players" }).click();
  await page.getByRole("button", { name: /^Delete / }).first().click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("has match history, so they can't be deleted")).toBeVisible();
  await expect(page.getByText(/foreign key/)).toHaveCount(0);
});
