import type { Page } from "@playwright/test";
import { names } from "./fake-backend";

/** The actions a scorer takes, in one place so a layout change is fixed once. */
export function scorer(page: Page) {
  const select = async (label: string, option: string) => {
    await page.getByRole("combobox", { name: label, exact: true }).click();
    await page.getByRole("option", { name: option }).click();
  };
  const group = (name: string) => page.getByRole("group", { name });
  return {
    async open() {
      await page.goto("/admin");
      await page.getByRole("button", { name: /Continue Scoring/ }).click();
      await page.getByTestId("striker").waitFor();
    },
    async players(striker: string, nonStriker: string, bowler: string) {
      await select("Select striker", names[striker]);
      await select("Select non-striker", names[nonStriker]);
      await select("Select bowler", names[bowler]);
    },
    newBatter: (id: string) => select("Select striker", names[id]),
    runs: (n: number) => group("Runs off the bat").getByRole("button", { name: String(n), exact: true }).click(),
    extras: (label: string) => group("Extras").getByRole("button", { name: label, exact: true }).click(),
    async wicket(who: string, how = "Bowled") {
      await page.getByRole("button", { name: "Wicket", exact: true }).click();
      await select("How out", how);
      await select("Who is out", names[who]);
    },
    save: page.getByRole("button", { name: /Save ball|Saving/ }),
    undo: page.getByRole("button", { name: "Undo" }),
    controls: () => page.getByRole("button", { name: "Match controls" }).click(),
    async onStrike() {
      return [
        await page.getByTestId("striker").locator("div").nth(1).innerText(),
        await page.getByTestId("non-striker").locator("div").nth(1).innerText(),
      ];
    },
  };
}
