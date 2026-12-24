import { test, expect } from "./fake-backend";

test("match stats credit the side that actually batted first", async ({ page, fake }) => {
  fake.match.toss_winner_id = "t2"; // the second-listed team bats first
  fake.addBall({ runs: 4 });
  await page.goto("/live/m1");
  const card = page.getByRole("region", { name: "Match stats" });
  await expect(card).toContainText("MDK are 4/0 after 0.1 overs.");
  await expect(page.getByText(/AI/, { exact: false }).filter({ hasText: /\bAI\b/ })).toHaveCount(0);
});
