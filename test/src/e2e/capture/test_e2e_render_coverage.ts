import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** Compare WebGL2 fragment coverage and transmission on the same software GPU. */
export async function test_e2e_render_coverage(): Promise<void> {
  const content: string = (await build({
    entryPoints: [
      path.join(
        repositoryRoot(),
        "packages/render/src/internal/test/coverage/checkRenderCoverage.ts",
      ),
    ],
    platform: "browser",
    format: "iife",
    globalName: "Coverage",
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page: Page = await browser.newPage();
    const errors: string[] = [];
    page.on("console", (message): void => {
      if (message.type() === "error") errors.push(message.text());
    });
    await page.exposeFunction("reportCoverage", (readings: string[]): void => {
      console.log("WebGL2 coverage", readings.join("\n"));
    });
    await page.addScriptTag({ content });
    // Await the diagnostic handoff even on failure, within the evaluation.
    const differences: string[] = await page.evaluate<string[]>(`
      (async () => {
        const readings = [];
        let differences;
        try {
          differences = Coverage.checkRenderCoverage(line => readings.push(line));
        } catch (error) {
          try { await reportCoverage(readings); }
          catch (relay) { console.error("Could not report WebGL2 coverage", relay); }
          throw error;
        }
        await reportCoverage(readings);
        return differences;
      })()
    `);
    assert.deepEqual([...errors, ...differences], []);
  } finally {
    await browser.close();
  }
}
