import type { Page } from "playwright-core";

import { checkStageSize } from "./checkStageSize";

import { FIGURE_RANGES } from "../people/FIGURE_RANGES";

const CANVAS = "[data-person] canvas";
const READY = '[data-person][data-state="ready"]';

/** The shown person turns and fits a phone, every other one loads, and the inputs offer adults only. */
export async function checkPeople(page: Page, problems: string[]): Promise<void> {
  await page.waitForFunction((selector) => {
    const canvas = document.querySelector<HTMLCanvasElement>(selector);
    return canvas && canvas.getContext("2d")!.getImageData(0, 0, 1, 1).data[3] !== 0;
  }, CANVAS);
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
  if (await people.count() < 2) problems.push("There is no second person to choose.");
  const sexes = page.getByRole("group", { name: "Sex" }).getByRole("button");
  if (await sexes.count() !== 2) problems.push("The choice of sex is incomplete.");
  const firstFrame = await page.locator("[data-person]").evaluateHandle((view) => {
    const canvas = view.querySelector("canvas")!;
    let ready: string | undefined;
    const observer = new MutationObserver(() => {
      if (view.getAttribute("data-state") === "ready") ready = canvas.toDataURL();
    });
    observer.observe(view, { attributeFilter: ["data-state"] });
    return async () => {
      observer.disconnect();
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      return ready === canvas.toDataURL();
    };
  });
  for (const sex of await sexes.all()) {
    await sex.click();
    await page.waitForSelector(READY);
    if ((await sex.getAttribute("aria-pressed")) !== "true")
      problems.push(`${await sex.textContent()} did not become the chosen sex.`);
  }
  if (!await firstFrame.evaluate((matches) => matches()))
    problems.push("The canvas changed after the selected person was reported ready.");
  await firstFrame.dispose();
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
  await checkStageSize(page, CANVAS);
  await page.setViewportSize(original);
  await checkStageSize(page, CANVAS);
}

/** What the person's canvas shows, as text. */
function pixels(page: Page): Promise<string> {
  return page.locator(CANVAS).evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());
}
