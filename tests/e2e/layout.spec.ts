import type { Page } from "@playwright/test";
import { test, expect } from "./fake-backend";
import { scorer } from "./scorer";

const overflow = (page: Page) =>
  page.evaluate(() => ({
    x: document.documentElement.scrollWidth - window.innerWidth,
    y: document.documentElement.scrollHeight - window.innerHeight,
  }));

const play = (fake: import("./fake-backend").Fake) => {
  [1, 4, 0, 2, 6, 1, 0].forEach((runs, i) =>
    fake.addBall({ runs, over_number: Math.floor(i / 6), ball_number: (i % 6) + 1, is_boundary_four: runs === 4, is_boundary_six: runs === 6 }),
  );
};

for (const path of ["/", "/live/m1", "/admin", "/auth", "/privacy", "/account"]) {
  for (const width of [360, 390]) {
    test(`${path} fits a ${width}px phone`, async ({ page, fake }) => {
      play(fake);
      await page.setViewportSize({ width, height: 780 });
      await page.goto(path);
      await page.waitForTimeout(800);
      expect((await overflow(page)).x).toBeLessThanOrEqual(0);
      await page.screenshot({ path: `test-results/shots/${path.replace(/\W+/g, "") || "home"}-${width}.png`, fullPage: true });
    });
  }
}

test("the scorer sees the score and the Save button together", async ({ page, fake }) => {
  play(fake);
  const s = scorer(page);
  await s.open();
  await expect(page.getByRole("region", { name: "Score" })).toBeInViewport({ ratio: 1 });
  await expect(page.getByTestId("striker")).toContainText("Arun");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "test-results/shots/scoring.png" });
  await expect(s.save).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("region", { name: "Score" })).toBeInViewport({ ratio: 1 });
});

for (const [width, height] of [[1920, 1080], [1366, 768], [1280, 720]]) {
  test(`the TV page fits ${width}x${height}`, async ({ page, fake }) => {
    play(fake);
    fake.match.current_innings = 2;
    fake.addBall({ innings: 2, runs: 4, striker_id: "B1", non_striker_id: "B2", bowler_id: "A1" });
    await page.setViewportSize({ width, height });
    await page.goto("/tv/m1");
    await page.getByRole("main").waitFor();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `test-results/shots/tv-${width}.png` });
    expect(await overflow(page)).toEqual({ x: 0, y: 0 });
    // Nothing may be cut off inside its panel either.
    const clipped = await page.locator(".score-card-tv").evaluateAll((els) =>
      els.filter((e) => e.scrollHeight > e.clientHeight + 1 || e.getBoundingClientRect().bottom > window.innerHeight).length,
    );
    expect(clipped).toBe(0);
  });
}
