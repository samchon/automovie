import type { IWarmArchiveWebGL2Report } from "@automovie/config";
import { build } from "esbuild";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import type { ISparseMorphWebGL2Report } from "../../internal/skin/ISparseMorphWebGL2Report";

const WARM_MAX_ARCHIVE_BYTES: number = 15 * 1024 * 1024;
/**
 * Read the WebGL2 skinning shader's float output for both blend methods and
 * verify multi-region CSR sparse morphs, normal deltas, shadow/wear/outline
 * passes, post-`applyShape` live parity (`<= 1e-6 m`), 1,000-step GPU memory
 * invariance, and `<= 15 MiB` VRAM accounting parity.
 *
 * Specimen-agnostic general E2E test: preserves zero specimen references. When
 * generic `AUTOMOVIE_WARM_SKIN_ARCHIVE` and `AUTOMOVIE_WARM_SKIN_IDENTITY` env
 * variables are explicitly provided, also runs the specimen-agnostic warm
 * archive WebGL2 verifier against that archive. Dedicated specimen-specific
 * warm acceptance (including `#5154` `AutoMovieHumanParametricShape` end-to-end
 * evaluation) lives separately in `test/src/executable/verifyHumanWarmWebGL2.mts`.
 * Run with Playwright Chromium installed.
 */
export async function test_e2e_skin_readback(): Promise<void> {
  const skinScript: string = (
    await build({
      entryPoints: [
        path.resolve(__dirname, "../../internal/skin/checkSkinReadback.ts"),
      ],
      platform: "browser",
      format: "iife",
      globalName: "SkinFixture",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
    })
  ).outputFiles[0]!.text;
  const sparseScript: string = (
    await build({
      entryPoints: [
        path.resolve(
          __dirname,
          "../../internal/skin/checkSparseMorphWebGL2.ts",
        ),
      ],
      platform: "browser",
      format: "iife",
      globalName: "SparseMorphFixture",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
    })
  ).outputFiles[0]!.text;
  const browser: Browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  });
  try {
    const page: Page = await browser.newPage();
    await page.addScriptTag({ content: skinScript });
    await page.addScriptTag({ content: sparseScript });
    const errors: number[] = await page.evaluate<number[]>(
      "SkinFixture.checkSkinReadback()",
    );
    assert.equal(errors.length, 4 * ((4 + 3 * 55) * (3 + 101 * 3) + 4));
    const maximum: number = errors.reduce(
      (a: number, b: number): number => Math.max(a, b),
      0,
    );
    assert.ok(maximum <= 1e-6, `GPU discrepancy reached ${maximum} metres`);

    const sparse: ISparseMorphWebGL2Report =
      await page.evaluate<ISparseMorphWebGL2Report>(
        "SparseMorphFixture.checkSparseMorphWebGL2()",
      );
    assert.equal(sparse.pieceCount, 3);
    assert.equal(sparse.glErrorCount, 0);
    assert.equal(sparse.wornGlError, 0);
    assert.equal(sparse.unskinnedGlError, 0);
    assert.equal(sparse.outlineGlError, 0);
    assert.equal(sparse.filmOcclusionGlError, 0);
    assert.ok(
      sparse.litNonEmptyPixels > 0,
      "Expected non-empty shaded pixels on multi-region sparse morph draw",
    );
    assert.ok(
      sparse.filmOcclusionLitPixels > 0,
      "Expected non-empty shaded pixels on film indirect occlusion sparse morph draw",
    );
    assert.ok(
      sparse.unskinnedCloneError <= 1e-6,
      `Unskinned cloned sparse morph vertex error reached ${sparse.unskinnedCloneError} m`,
    );
    assert.ok(
      sparse.maxInitialGpuError <= 1e-6,
      `Multi-region initial GPU error reached ${sparse.maxInitialGpuError} m`,
    );
    assert.ok(
      sparse.maxPostApplyShapeGpuError <= 1e-6,
      `Post-applyShape GPU vs CPU error reached ${sparse.maxPostApplyShapeGpuError} m`,
    );
    assert.ok(
      sparse.maxPostApplyShapeVsFreshError <= 1e-6,
      `Post-applyShape GPU vs fresh model error reached ${sparse.maxPostApplyShapeVsFreshError} m`,
    );
    assert.ok(
      sparse.maxMorphDeltasOnlyGpuError <= 1e-6,
      `morphDeltas-only GPU parity error reached ${sparse.maxMorphDeltasOnlyGpuError} m`,
    );
    assert.ok(
      sparse.maxDenseMultiTargetGpuError <= 1e-6,
      `16-target head-height 8-slot DQ GPU error reached ${sparse.maxDenseMultiTargetGpuError} m`,
    );
    assert.ok(
      sparse.maxNormalReadbackGpuError <= 1e-4,
      `16-target RGBA16F normal readback GPU error reached ${sparse.maxNormalReadbackGpuError}`,
    );
    assert.equal(sparse.memoryGeometriesStep999, sparse.memoryGeometriesStep0);
    assert.equal(sparse.memoryTexturesStep999, sparse.memoryTexturesStep0);
    assert.equal(sparse.preparedMorphBytes, sparse.inventoryMorphBytes);
    assert.equal(sparse.groupMorphBytes, sparse.inventoryMorphBytes);
    assert.equal(sparse.lod60kMorphBytes, sparse.lod60kInventoryMorphBytes);
    assert.ok(
      sparse.lod60kMorphBytes <= 15 * 1024 * 1024,
      `60k-vertex sparse morph VRAM ${sparse.lod60kMorphBytes} B exceeded 15 MiB`,
    );
    assert.ok(
      sparse.applyShapeAvgMs <= 16.6,
      `1,000-step applyShape average ${sparse.applyShapeAvgMs.toFixed(3)} ms exceeded 16.6 ms`,
    );

    // Optional specimen-agnostic warm archive check when explicitly supplied.
    const warmPath: string | undefined =
      process.env.AUTOMOVIE_WARM_SKIN_ARCHIVE?.trim();
    const warmIdentity: string | undefined =
      process.env.AUTOMOVIE_WARM_SKIN_IDENTITY?.trim();
    if (
      warmPath === undefined ||
      warmPath.length === 0 ||
      warmIdentity === undefined ||
      warmIdentity.length === 0
    )
      return;

    const archiveBuffer: Buffer = await readFile(path.resolve(warmPath));
    const warmScript: string = (
      await build({
        entryPoints: [
          path.join(
            repositoryRoot(),
            "packages/human/src/internal/test/skin-rig/checkWarmArchiveWebGL2.ts",
          ),
        ],
        platform: "browser",
        format: "iife",
        globalName: "WarmArchiveFixture",
        bundle: true,
        write: false,
        define: { "process.env.NODE_ENV": '"production"' },
      })
    ).outputFiles[0]!.text;

    const warmPage: Page = await browser.newPage();
    try {
      await warmPage.route(
        WARM_PAGE_URL,
        (route: Route): Promise<void> =>
          route.fulfill({
            status: 200,
            contentType: "text/html",
            body: "<!doctype html><html><body></body></html>",
          }),
        { times: 1 },
      );
      await warmPage.route(
        WARM_ARCHIVE_URL,
        (route: Route): Promise<void> =>
          route.fulfill({
            status: 200,
            contentType: "application/octet-stream",
            body: archiveBuffer,
          }),
        { times: 1 },
      );
      await warmPage.goto(WARM_PAGE_URL);
      await warmPage.addScriptTag({ content: warmScript });

      const report: IWarmArchiveWebGL2Report =
        await warmPage.evaluate<IWarmArchiveWebGL2Report>(
          `WarmArchiveFixture.checkWarmArchiveWebGL2(${JSON.stringify(WARM_ARCHIVE_URL)}, ${JSON.stringify(warmIdentity)})`,
        );

      assert.ok(report.archiveBytes <= WARM_MAX_ARCHIVE_BYTES);
      assert.equal(report.glErrorCount, 0);
      assert.ok(report.litNonEmptyPixels > 0);
      assert.equal(report.cullingExactFallbacks, 0);
      assert.equal(report.lazyGettersPreserved, true);
      assert.equal(report.preparedMorphBytes, report.inventoryMorphBytes);
      assert.equal(report.groupMorphBytes, report.inventoryMorphBytes);
      assert.ok(report.preparedMorphBytes <= WARM_MAX_ARCHIVE_BYTES);
      assert.ok(report.maxInitialGpuError <= 1e-6);
      assert.ok(report.maxPostApplyShapeGpuError <= 1e-6);
      assert.equal(
        report.memoryGeometriesStepLast,
        report.memoryGeometriesStep0,
      );
      assert.equal(report.memoryTexturesStepLast, report.memoryTexturesStep0);
      assert.ok(
        report.applyPoseMaxMs <= 16.6,
        `Warm playback worst frame ${report.applyPoseMaxMs.toFixed(3)} ms exceeded 16.6 ms`,
      );
      assert.ok(
        report.applyShapeAllStepsMaxMs <= 16.6,
        `Warm standalone applyShape worst step ${report.applyShapeAllStepsMaxMs.toFixed(3)} ms exceeded 16.6 ms`,
      );
    } finally {
      await warmPage.close();
    }
  } finally {
    await browser.close();
  }
}
const WARM_PAGE_URL: string = "http://127.0.0.1/__automovie_warm_skin.html";

const WARM_ARCHIVE_URL: string = "http://127.0.0.1/__automovie_warm_skin.bin";
