import { expect, test } from "@playwright/test";

test("dashboard loads and navigation works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
  await page.getByRole("link", { name: "Settings" }).first().click();
  await expect(page.getByRole("heading", { name: "Settings" })).toBeVisible();
  await expect(page.getByText("Backup and restore")).toBeVisible();
});

test("kana lessons: add all hiragana and review the first card", async ({ page }) => {
  await page.goto("/kana/");
  await page.getByRole("button", { name: /Add all hiragana/ }).click();
  await expect(page.getByText(/Added \d+ cards/)).toBeVisible();
  await page.goto("/review/");
  await page.getByRole("button", { name: "Start review" }).click();
  await page.getByRole("button", { name: /Show answer/ }).click();
  await page.getByRole("button", { name: /Good/ }).click();
  await page.reload();
  await page.goto("/");
  await expect(page.getByText(/1 of \d+ reviews/)).toBeVisible(); // progress survives a reload
});

test("dictionary search", async ({ page }) => {
  await page.goto("/dictionary/");
  await page.getByLabel("Search the dictionary").fill("neko");
  await expect(page.getByText("猫").first()).toBeVisible({ timeout: 20_000 });
});
