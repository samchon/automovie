import type { Page } from "playwright-core";

import { FIGURE_RANGES } from "../people/FIGURE_RANGES";

const CANVAS = "[data-person] canvas";
const READY = '[data-person][data-state="ready"]';

/** The shown person turns and fits a phone, every other one loads, and the inputs offer adults only. */
export async function checkPeople(page: Page, problems: string[]): Promise<void> {
  const front: string = await pixels(page);
  await page.locator(CANVAS).press("ArrowRight");
  await page.waitForTimeout(200);
  if ((await pixels(page)) === front) problems.push("The arrow key did not turn the person.");
  await page.getByRole("button", { name: "Reset view" }).click();
  await page.waitForTimeout(200);
  if ((await pixels(page)) !== front) problems.push("The person did not turn back.");

  const age = page.getByRole("slider", { name: "Age" });
  await age.press("Home");
  if ((await age.inputValue()) !== "18" || FIGURE_RANGES.age[0] !== 18)
    problems.push(`The youngest age is ${await age.inputValue()}.`);

  const people = page.locator('[aria-label="Finished people"] button');
  for (const person of await people.all()) {
    await person.click();
    await page.waitForSelector(READY);
    if ((await person.getAttribute("aria-pressed")) !== "true")
      problems.push(`${await person.textContent()} did not become the shown person.`);
  }

  const original = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: original.height });
  if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth))
    problems.push("The people are wider than a phone.");
  await page.setViewportSize(original);
}

/** What the person's canvas shows, as text. */
function pixels(page: Page): Promise<string> {
  return page.locator(CANVAS).evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
}
