import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

/**
 * Read the WebGL2 skinning shader's float output for both blend methods.
 * Run with Playwright Chromium installed.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers a live morph, pivoted non-uniform stretch, root placement, release and replay, and state restoration on a thrown visitor.
 * @evidence contracts/development/testing.md#behavioral-verification Draws in Chromium, reads every patch vertex back from a floating-point target and compares the resulting local positions within one micrometre.
 * @evidence contracts/development/testing.md#independent-expectations The first vertex has an analytic morphed and scaled position. At 55 large turns the strip checks 129 blend ratios against independent CPU positions.
 */
export async function test_integration_skin_readback(): Promise<void> {
  const script: string = (await build({
    entryPoints: [path.resolve(__dirname, "../../internal/skin/checkSkinReadback.ts")],
    platform: "browser",
    format: "iife",
    globalName: "SkinFixture",
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const page: Page = await browser.newPage();
    await page.addScriptTag({ content: script });
    const errors: number[] = await page.evaluate<number[]>("SkinFixture.checkSkinReadback()");
    assert.equal(errors.length, 2 * (59 * (3 + 129 * 3) + 4));
    assert.ok(errors.every((error: number): boolean => error <= 1e-6),
      `GPU discrepancy reached ${Math.max(...errors)} metres`);
  } finally {
    await browser.close();
  }
}
