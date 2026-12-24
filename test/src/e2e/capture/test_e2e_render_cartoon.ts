import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";

/** Compile every form of a cartoon and compare its tones with the light, on the software GPU. */
export async function test_e2e_render_cartoon(): Promise<void> {
  const content: string = (await build({
    entryPoints: [
      path.join(
        repositoryRoot(),
        "packages/render/src/internal/test/coverage/checkCartoonCoverage.ts",
      ),
    ],
    platform: "browser",
    format: "iife",
    globalName: "Cartoon",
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
    await page.addScriptTag({ content });
    const differences: string[] = await page.evaluate<string[]>(
      "Cartoon.checkCartoonCoverage()",
    );
    assert.deepEqual([...errors, ...differences], []);
  } finally {
    await browser.close();
  }
}
