import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

/**
 * Read the WebGL2 skinning shader's float output for both blend methods.
 * Run with Playwright Chromium installed.
 */
export async function test_integration_skin_readback(): Promise<void> {
  const script: string = (await build({
    entryPoints: [
      path.resolve(__dirname, "../../internal/skin/checkSkinReadback.ts"),
    ],
    platform: "browser",
    format: "iife",
    globalName: "SkinFixture",
    bundle: true,
    write: false,
    define: { "process.env.NODE_ENV": '"production"' },
  })).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page: Page = await browser.newPage();
    await page.addScriptTag({ content: script });
    const errors: number[] = await page.evaluate<number[]>(
      "SkinFixture.checkSkinReadback()",
    );
    assert.equal(errors.length, 4 * ((4 + 3 * 55) * (3 + 101 * 3) + 4));
    const maximum: number = errors.reduce(
      (a: number, b: number): number => Math.max(a, b),
      0,
    );
    assert.ok(maximum <= 1e-6, `GPU discrepancy reached ${maximum} metres`);
  } finally {
    await browser.close();
  }
}
