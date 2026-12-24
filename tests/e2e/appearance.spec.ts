import { test, expect } from "./fake-backend";
import { scorer } from "./scorer";

const isDark = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.classList.contains("dark"));
const primary = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.style.getPropertyValue("--primary"));

test("theme and accent are kept after a reload", async ({ page, fake }) => {
  fake.addBall({ runs: 2 });
  await page.goto("/live/m1");
  const before = await primary(page);
  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: "Dark" }).click();
  await page.getByRole("button", { name: "Orange" }).click();
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/shots/appearance-dialog.png", animations: "disabled" });
  await page.reload();
  expect(await isDark(page)).toBe(true);
  expect(await primary(page)).not.toBe(before);
  await page.waitForTimeout(800);
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/shots/dark-orange.png", animations: "disabled" });
});

test("the 3D background loads only when chosen, and never while scoring", async ({ page, fake }) => {
  const threeRequests: string[] = [];
  page.on("request", (r) => /BallsScene|three/.test(r.url()) && threeRequests.push(r.url()));
  fake.addBall({ runs: 2 });
  await page.goto("/live/m1");
  await page.waitForTimeout(800);
  await expect(page.getByTestId("backdrop")).toHaveCount(0);
  expect(threeRequests).toEqual([]);

  await page.getByRole("button", { name: "Appearance" }).click();
  await page.getByRole("button", { name: "3D cricket balls" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("backdrop")).toBeVisible();
  await expect.poll(() => threeRequests.length).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  await page.waitForTimeout(600);
  await page.screenshot({ path: "test-results/shots/balls.png", animations: "disabled" });

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "test-results/shots/balls-wide.png" });
  await page.setViewportSize({ width: 390, height: 844 });
  await scorer(page).open();
  await expect(page.getByTestId("backdrop")).toHaveCount(0);
});
