import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import type { Locator, Page } from "playwright-core";

/** A synthetic 120 px stature projects the 280 mm waist to 21 px. */
export async function checkPhotoEdits(page: Page, timeout: number): Promise<void> {
  const site: Locator = page.getByRole("combobox", { name: "Measurement", exact: true });
  const measure: Locator = page.getByRole("button", { name: "Measure all views" });
  const generate: Locator = page.getByRole("button", { name: "Generate parameters" });
  const text: Locator = page.getByLabel("Neutral parameters");
  await page.getByLabel("Known height (mm, optional)").fill("1600");
  for (const [field, row] of [["stature", "4"], ["floor", "124"]] as const) {
    await site.selectOption(field);
    await page.getByLabel("Row (px)", { exact: true }).fill(row);
  }
  await site.selectOption("waistBreadth");
  const row: Locator = page.getByLabel("Row", { exact: true });
  const left: Locator = page.getByLabel("Left", { exact: true });
  const right: Locator = page.getByLabel("Right", { exact: true });
  await row.fill("49");
  await left.fill("53");
  await right.fill("76");
  await row.fill("50");
  assert.equal(await left.inputValue(), "");
  assert.equal(await right.inputValue(), "");
  await left.fill("54");
  await right.fill("75");
  const evidence: Locator = page.getByRole("combobox", { name: "What do these edges show?" });
  await evidence.selectOption("envelope");
  await page.getByLabel("Outward allowance per edge (px)").fill("1");
  await measure.click();
  const waist: Locator = page.getByRole("row").filter({ hasText: "Natural waist width" });
  await waist.getByText("Unresolved", { exact: true }).waitFor({ timeout });
  await generate.click();
  await text.waitFor({ timeout });
  const saved: string = await text.inputValue();
  assert.doesNotMatch(saved, /negative-control-|silhouette|faceFindings/);
  const edited: IAutoMovieHumanParameters = JSON.parse(saved);
  assert.equal(edited.body.anatomy.waistBreadth, undefined);
  edited.body.anatomy.waistBreadth = 320;
  edited.body.anatomy.waistHeight = 1000;
  await text.fill(JSON.stringify(edited));
  await page.getByRole("button", { name: "Apply edits" }).click();
  // A 24 px prediction exceeds the 23 px upper bound by 1 px.
  const bound: Locator = waist.filter({ hasText: "At most 23.00 px" });
  await bound.getByText("1.00 px", { exact: true }).waitFor({ timeout });
  // The 75 px height from the floor at 124 falls one row above 50.
  await bound.getByText("-1.00 px", { exact: true }).waitFor({ timeout });
  // Cancel as soon as the page offers the action, even if the compiler is still loading.
  const surface = page.getByRole("button", { name: "Measure regenerated surface" });
  await surface.evaluate((button) => {
    const section = button.closest("details")!;
    const changes = new MutationObserver(() => {
      const cancel = Array.from(section.querySelectorAll("button"))
        .find((item) => item.textContent === "Cancel surface check");
      if (cancel) {
        changes.disconnect();
        cancel.click();
        section.dataset.cancelled = "true";
      }
    });
    changes.observe(section, { childList: true, subtree: true, characterData: true });
  });
  await surface.click({ timeout });
  await page.locator('details[data-cancelled="true"]').getByRole("button", { name: "Measure regenerated surface" })
    .waitFor({ timeout });
  await evidence.selectOption("surface");
  await measure.click();
  await waist.getByText(/280\.0 mm/).waitFor({ timeout });
  await page.getByLabel("Age (years)").fill("30");
  await page.getByLabel("Mass (kg)").fill("64");
  await generate.click();
  await text.waitFor({ timeout });
  const accepted: string = await text.inputValue();
  const direct: IAutoMovieHumanParameters = JSON.parse(accepted);
  assert.ok(Math.abs(direct.body.anatomy.waistBreadth! - 280) < 1e-9);
  const survey: Locator = page.getByRole("button", { name: "Save survey evidence" });
  await survey.waitFor({ timeout });
  await page.getByLabel("Open survey evidence for this body").setInputFiles({
    name: "neutral.json", mimeType: "application/json", buffer: Buffer.from(accepted),
  });
  await page.getByRole("alert").filter({ hasText: "Survey evidence was not applied" }).waitFor({ timeout });
  assert.equal(await survey.count(), 0);
  assert.equal(await page.getByRole("button", { name: "Save versioned Human record" }).count(), 0);
  assert.ok(await page.getByRole("button", { name: "Save Human JSON" }).isDisabled());
  await page.getByRole("button", { name: "Return to the previous result" }).click();
  await survey.waitFor({ timeout });
  assert.equal(await text.inputValue(), accepted);
  await row.fill("51");
  assert.equal(await left.inputValue(), "");
  assert.equal(await right.inputValue(), "");
}
