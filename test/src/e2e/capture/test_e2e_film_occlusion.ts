import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

import type { IFilmOcclusionReport } from "../../internal/render/IFilmOcclusionReport";

/**
 * Read the film's ambient occlusion back from WebGL2: a bare plane stays lit
 * at three angles and two distances, the plane beside a fingertip-wide
 * cylinder lying on it darkens as the closed-form visibility says, and a corner
 * of two walls darkens as traced rays say at every size.
 */
export async function test_e2e_film_occlusion(): Promise<void> {
  const script: string = (
    await build({
      entryPoints: [path.resolve(__dirname, "../../internal/render/checkFilmOcclusionWebGL2.ts")],
      platform: "browser",
      format: "iife",
      globalName: "FilmOcclusionFixture",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
    })
  ).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    const page: Page = await browser.newPage();
    await page.addScriptTag({ content: script });
    const report: IFilmOcclusionReport = await page.evaluate<IFilmOcclusionReport>(
      "FilmOcclusionFixture.checkFilmOcclusionWebGL2()",
    );
    assert.equal(report.glErrors, 0);
    assert.equal(report.planes.length, 6);
    for (const { tilt, distance, least } of report.planes)
      assert.ok(least >= 0.99, `A plane at ${tilt} degrees and ${distance} m darkens itself to ${least}`);

    assert.equal(report.corners.length, 3);
    for (const { distance, error } of report.corners)
      assert.ok(error < 0.05, `A corner ${distance} m away is off its traced rays by ${error}`);

    // Eight steps resolve the crease coarsely, so the law bounds the mean over
    // each range: the width of the crease, and the open plane.
    const mean = (from: number, to: number): number => {
      const range: IFilmOcclusionReport.IContact[] = report.contact.filter(
        ({ distance }) => distance >= from && distance < to,
      );
      assert.ok(range.length > 0, `no pixel lies ${from} to ${to} m from the contact`);
      return range.reduce((sum, { drawn, law }) => sum + drawn - law, 0) / range.length;
    };
    const crease: number = mean(0.01, 0.03);
    assert.ok(Math.abs(crease) <= 0.05, `The crease's visibility is off its law by ${crease}`);
    const open: number = mean(0.19, 0.21);
    assert.ok(Math.abs(open) <= 0.01, `The open plane's visibility is off its law by ${open}`);
  } finally {
    await browser.close();
  }
}
