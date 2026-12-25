import { chromium, type Browser, type Page } from "playwright";

/**
 * Run scripts in an empty page whose WebGL2 is Chromium's software GPU, so
 * every machine draws the same pixels.
 *
 * @param scripts Texts of the scripts that the page loads, in order.
 * @param run What to do in the page. It also gets the list to which the page
 *   adds each error of its console.
 */
export async function runOnSoftwareGpu(
  scripts: readonly string[],
  run: (page: Page, errors: readonly string[]) => Promise<void>,
): Promise<void> {
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page: Page = await browser.newPage();
    const errors: string[] = [];
    page.on("console", (message): void => {
      if (message.type() === "error") errors.push(message.text());
    });
    for (const content of scripts) await page.addScriptTag({ content });
    await run(page, errors);
  } finally {
    await browser.close();
  }
}
