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
  await evidence.selectOption("surface");
  await measure.click();
  await waist.getByText(/280\.0 mm/).waitFor({ timeout });
  await generate.click();
  await text.waitFor({ timeout });
  const direct: IAutoMovieHumanParameters = JSON.parse(await text.inputValue());
  assert.ok(Math.abs(direct.body.anatomy.waistBreadth! - 280) < 1e-9);
  await row.fill("51");
  assert.equal(await left.inputValue(), "");
  assert.equal(await right.inputValue(), "");
}
