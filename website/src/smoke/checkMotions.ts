import type { Page } from "playwright-core";

import { checkStageSize } from "./checkStageSize";

import { MOTIONS } from "../showcase/catalog/MOTIONS";

/** Every card loads its example as it comes near, plays when focused and stands again. */
export async function checkMotionCards(page: Page, problems: string[]): Promise<void> {
  for (const { id } of MOTIONS) {
    const card = page.locator(`[data-motion-card="${id}"]`);
    if (await card.locator("a").getAttribute("href") !== `/motions/?motion=${id}`)
      problems.push(`The card for ${id} links to another example.`);
    await card.scrollIntoViewIfNeeded();
    await page.waitForSelector(`[data-motion-card="${id}"]:not([data-state="loading"])`);
    if (await card.getAttribute("data-state") !== "ready")
      problems.push(`The motion card ${id} did not load.`);
  }
  const { id, title } = MOTIONS[0];
  const link = page.locator(`[data-motion-card="${id}"] a`);
  const still: string = await pixels(page, `[data-motion-card="${id}"] canvas`);
  await link.focus();
  await page.waitForTimeout(700);
  if ((await pixels(page, `[data-motion-card="${id}"] canvas`)) === still)
    problems.push(`The focused card ${title} does not play.`);
  await link.blur();
  await page.waitForTimeout(200);
  if ((await pixels(page, `[data-motion-card="${id}"] canvas`)) !== still)
    problems.push(`The card ${title} did not go back to its still pose.`);
  await link.click();
  await page.waitForSelector(`[data-motion="${id}"][data-state="ready"]`);
  if (new URL(page.url()).searchParams.get("motion") !== id)
    problems.push("The opened motion and its address disagree.");
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.waitForSelector("[data-motion]", { state: "detached" });
}

/** An opened example plays, stops, runs to its end, turns, fits a phone and follows the history. */
export async function checkOpenedMotion(page: Page, problems: string[]): Promise<void> {
  const canvas = "[data-motion] canvas";
  const slider = page.getByRole("slider", { name: "Time" });
  await page.waitForFunction((): boolean =>
    Number(document.querySelector<HTMLInputElement>('[aria-label="Time"]')!.value) > 0,
  );
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  const stopped: string = await slider.inputValue();
  await page.waitForTimeout(300);
  if ((await slider.inputValue()) !== stopped) problems.push("The stopped motion went on.");
  await slider.press("End");
  if ((await slider.inputValue()) !== (await slider.getAttribute("max")))
    problems.push("The slider did not reach the end.");
  await page.waitForTimeout(200);
  const front: string = await pixels(page, canvas);
  await page.locator(canvas).press("ArrowRight");
  await page.waitForTimeout(200);
  if ((await pixels(page, canvas)) === front) problems.push("The arrow key did not turn the picture.");
  await page.getByRole("button", { name: "Reset view" }).click();
  await page.waitForTimeout(200);
  if ((await pixels(page, canvas)) !== front) problems.push("The picture did not turn back.");

  const original = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: original.height });
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    problems.push("The opened motion is wider than a phone.");
  await checkStageSize(page, canvas);
  await page.setViewportSize(original);
  await checkStageSize(page, canvas);

  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.waitForSelector("[data-motion]", { state: "detached" });
  await page.goBack();
  await page.waitForSelector('[data-motion][data-state="ready"]');
}

/** With reduced motion an opened example waits for its button. */
export async function checkReducedMotion(page: Page, problems: string[]): Promise<void> {
  await page.waitForTimeout(500);
  if ((await page.getByRole("slider", { name: "Time" }).inputValue()) !== "0")
    problems.push("The motion began by itself under reduced motion.");
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await page.waitForFunction((): boolean =>
    Number(document.querySelector<HTMLInputElement>('[aria-label="Time"]')!.value) > 0,
  );
}

/** What a canvas shows, as text. */
function pixels(page: Page, selector: string): Promise<string> {
  return page.locator(selector).evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
}
