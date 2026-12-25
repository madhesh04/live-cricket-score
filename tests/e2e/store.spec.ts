import { test, expect } from "./fake-backend";

test("the privacy policy is public and says how to delete an account", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("sb-fake-auth-token"));
  await page.goto("/privacy");
  await expect(page.getByRole("heading", { name: "Privacy policy" })).toBeVisible();
  await expect(page.getByRole("link", { name: "delete your account" })).toHaveAttribute("href", "/account");
});

test("an account can be deleted after confirming", async ({ page, fake }) => {
  await page.goto("/account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel" }).click();
  expect(fake.rpcCalls).not.toContain("delete_own_account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect.poll(() => fake.rpcCalls).toContain("delete_own_account");
  await expect(page).toHaveURL(/\/$/);
});

test("signed-out visitors are asked to sign in before deleting", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("sb-fake-auth-token"));
  await page.goto("/account");
  await expect(page.getByRole("link", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete my account" })).toHaveCount(0);
});

test("the session is cleared even if signing out fails", async ({ page, fake }) => {
  fake.fault.signOut = true;
  await page.goto("/account");
  await page.getByRole("button", { name: "Delete my account" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await page.evaluate(() => Object.keys(localStorage).filter((k) => k.endsWith("-auth-token")))).toEqual([]);
});
