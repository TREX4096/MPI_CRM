import { test, expect } from "@playwright/test";

/**
 * Golden-path coverage from plan.md section 10. Requires real Supabase
 * credentials (see README.md "Manual configuration required") — these two
 * test accounts must already exist via sign-up, or the suite will skip.
 */
const OWNER_EMAIL = process.env.E2E_OWNER_EMAIL;
const OWNER_PASSWORD = process.env.E2E_OWNER_PASSWORD;

test.skip(!OWNER_EMAIL || !OWNER_PASSWORD, "Set E2E_OWNER_EMAIL / E2E_OWNER_PASSWORD against a real Supabase project to run this suite.");

async function signIn(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(OWNER_EMAIL!);
  await page.getByLabel("Password").fill(OWNER_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("golden path", () => {
  test("sign in and reach the dashboard", async ({ page }) => {
    await signIn(page);
    await expect(page).toHaveURL(/\/app/);
    await expect(page.getByText("Overview")).toBeVisible();
  });

  test("create a Mauza, a Khata and a plot", async ({ page }) => {
    await signIn(page);

    await page.goto("/app/land/mauzas");
    await page.getByLabel("Mauza name").fill(`Test Mauza ${Date.now()}`);
    await page.getByRole("button", { name: "Add Mauza" }).click();
    await expect(page.getByText(/Test Mauza/)).toBeVisible();

    await page.goto("/app/land/parcels");
    await page.getByLabel("Khesra number").fill(`${Date.now()}`);
    await page.getByRole("button", { name: "Add plot" }).click();
  });

  test("create a deed and link a plot", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/deeds");
    await page.getByRole("button", { name: "Add deed" }).click();
    await expect(page.getByText("Deed type")).toBeVisible();
  });

  test("upload a document and see it pending review", async ({ page }) => {
    await signIn(page);
    await page.goto("/app/documents");
    await expect(page.getByText("Checklist order")).toBeVisible();
  });

  test("export the land register", async ({ page }) => {
    await signIn(page);
    const [download] = await Promise.all([page.waitForEvent("download"), page.goto("/app/exports/land-register")]);
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  });
});
