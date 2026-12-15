import { build } from "esbuild";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as path from "node:path";
import { chromium, type Browser, type Page, type Route } from "playwright";

import { repositoryRoot } from "../../internal/evidence/repositoryRoot";
import type { IRealF1WarmArchiveWebGL2Report } from "../../internal/skin/IRealF1WarmArchiveWebGL2Report";
import type { ISparseMorphWebGL2Report } from "../../internal/skin/ISparseMorphWebGL2Report";
import type { IWarmF1SkinArchiveResolution } from "../../internal/skin/IWarmF1SkinArchiveResolution";
import { resolveWarmF1SkinArchive } from "../../internal/skin/resolveWarmF1SkinArchive";

const REAL_F1_MAX_ARCHIVE_BYTES: number = 15 * 1024 * 1024;
const REAL_F1_WARM_PAGE_URL: string =
  "http://127.0.0.1/__automovie_real_f1_warm.html";
const REAL_F1_WARM_ARCHIVE_URL: string =
  "http://127.0.0.1/__automovie_real_f1_warm.skin";

/**
 * Read the WebGL2 skinning shader's float output for both blend methods and
 * verify multi-region CSR sparse morphs, normal deltas, shadow/wear/outline
 * passes, post-`applyShape` live parity (`<= 1e-6 m`), 1,000-step GPU memory
 * invariance, and `<= 15 MiB` VRAM accounting parity.
 *
 * When a pre-prepared warm real-F1 skin archive is already present on disk
 * (via `AUTOMOVIE_HUMAN_SKIN_ARCHIVE`, `AUTOMOVIE_HUMAN_SKIN_CACHE_DIR`, or
 * the local human-skin cache directory), also decodes that warm archive in
 * Chromium without ever triggering cold F1 construction and verifies real-F1
 * WebGL2 readback parity, conservative culling bounds, live `applyShape`
 * invariance, and `<= 15 MiB` sparse morph VRAM accounting.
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

    const warmArchive: IWarmF1SkinArchiveResolution = resolveWarmF1SkinArchive(
      repositoryRoot(),
    );
    if (warmArchive.archivePath === null) {
      console.info(
        `[test_e2e_skin_readback] Real-F1 warm archive absent (v${warmArchive.version}/${warmArchive.identity.slice(7)}); synthetic WebGL2 checks passed and real-F1 warm readback skipped (set AUTOMOVIE_HUMAN_SKIN_ARCHIVE or AUTOMOVIE_REQUIRE_REAL_F1_READBACK=1 to enforce).`,
      );
      return;
    }

    const archiveBuffer: Buffer = await readFile(warmArchive.archivePath);
    const realF1Script: string = (
      await build({
        entryPoints: [
          path.resolve(
            __dirname,
            "../../internal/skin/checkRealF1WarmArchiveWebGL2.ts",
          ),
        ],
        platform: "browser",
        format: "iife",
        globalName: "RealF1WarmFixture",
        bundle: true,
        write: false,
        define: { "process.env.NODE_ENV": '"production"' },
      })
    ).outputFiles[0]!.text;

    const realF1Page: Page = await browser.newPage();
    try {
      await realF1Page.route(
        REAL_F1_WARM_PAGE_URL,
        (route: Route): Promise<void> =>
          route.fulfill({
            status: 200,
            contentType: "text/html",
            body: "<!doctype html><html><body></body></html>",
          }),
        { times: 1 },
      );
      await realF1Page.route(
        REAL_F1_WARM_ARCHIVE_URL,
        (route: Route): Promise<void> =>
          route.fulfill({
            status: 200,
            contentType: "application/octet-stream",
            body: archiveBuffer,
          }),
        { times: 1 },
      );
      await realF1Page.goto(REAL_F1_WARM_PAGE_URL);
      await realF1Page.addScriptTag({ content: realF1Script });

      const realF1: IRealF1WarmArchiveWebGL2Report =
        await realF1Page.evaluate<IRealF1WarmArchiveWebGL2Report>(
          `RealF1WarmFixture.checkRealF1WarmArchiveWebGL2(${JSON.stringify(REAL_F1_WARM_ARCHIVE_URL)}, ${JSON.stringify(warmArchive.identity)})`,
        );

      console.info(
        `[test_e2e_skin_readback] real-f1-warm ${JSON.stringify({
          source: warmArchive.source,
          version: warmArchive.version,
          identity: warmArchive.identity,
          ...realF1,
        })}`,
      );

      assert.ok(
        realF1.archiveBytes <= REAL_F1_MAX_ARCHIVE_BYTES,
        `Real-F1 warm archive ${realF1.archiveBytes} B exceeded 15 MiB`,
      );
      assert.ok(
        realF1.pieceCount >= 2,
        `Expected multi-piece real F1 skinned readback, observed ${realF1.pieceCount} piece(s)`,
      );
      assert.ok(
        realF1.bodyVertices > 0,
        `Expected positive real F1 body vertex count, observed ${realF1.bodyVertices}`,
      );
      assert.ok(
        realF1.morphTargetCount > 0,
        `Expected real F1 morph targets, observed ${realF1.morphTargetCount}`,
      );
      assert.equal(realF1.glErrorCount, 0);
      assert.ok(
        realF1.litNonEmptyPixels > 0,
        "Expected non-empty shaded pixels on real-F1 warm archive draw",
      );
      assert.equal(
        realF1.cullingExactFallbacks,
        0,
        `Expected zero exact-skinning culling fallbacks on real F1, observed ${realF1.cullingExactFallbacks}`,
      );
      assert.equal(
        realF1.lazyGettersPreserved,
        true,
        "Expected decoded real-F1 bodyMesh lazy getters to remain unmaterialized",
      );
      assert.equal(realF1.preparedMorphBytes, realF1.inventoryMorphBytes);
      assert.equal(realF1.groupMorphBytes, realF1.inventoryMorphBytes);
      assert.ok(
        realF1.preparedMorphBytes <= REAL_F1_MAX_ARCHIVE_BYTES,
        `Real-F1 sparse morph VRAM ${realF1.preparedMorphBytes} B exceeded 15 MiB`,
      );
      assert.ok(
        realF1.maxInitialGpuError <= 1e-6,
        `Real-F1 initial posed+expressed GPU discrepancy reached ${realF1.maxInitialGpuError} m`,
      );
      assert.ok(
        realF1.maxPostApplyShapeGpuError <= 1e-6,
        `Real-F1 post-applyShape GPU discrepancy reached ${realF1.maxPostApplyShapeGpuError} m`,
      );
      assert.equal(
        realF1.memoryGeometriesStepLast,
        realF1.memoryGeometriesStep0,
      );
      assert.equal(realF1.memoryTexturesStepLast, realF1.memoryTexturesStep0);
      assert.ok(
        realF1.applyShapeAvgMs <= 16.6,
        `Real-F1 standalone applyShape average ${realF1.applyShapeAvgMs.toFixed(3)} ms exceeded 16.6 ms`,
      );
      assert.equal(
        realF1.parametricNeutralIdentityExact,
        true,
        "Expected exact Object.is neutral identity from AutoMovieHumanParametricShape.evaluate",
      );
      assert.ok(
        realF1.parametricMaxDisplacementM > 0.005,
        `Expected meaningful real-F1 parametric displacement > 5 mm, observed ${realF1.parametricMaxDisplacementM.toFixed(6)} m`,
      );
      assert.ok(
        realF1.parametricPostEditGpuError <= 1e-6,
        `Real-F1 post-parametric evaluate+applyShape GPU discrepancy reached ${realF1.parametricPostEditGpuError} m`,
      );
      assert.equal(
        realF1.parametricRestoreIdentityExact,
        true,
        "Expected exact neutral identity=true after restoring real-F1 parametric sliders",
      );
      assert.ok(
        realF1.parametricRestoreMaxErrorM <= 1e-6,
        `Real-F1 neutral restore discrepancy reached ${realF1.parametricRestoreMaxErrorM} m`,
      );
      assert.ok(
        realF1.parametricEndToEndAvgMs <= 16.6,
        `Real-F1 end-to-end evaluate+applyShape average ${realF1.parametricEndToEndAvgMs.toFixed(3)} ms exceeded 16.6 ms (evaluate alone ${realF1.parametricEvaluateAvgMs.toFixed(3)} ms)`,
      );
    } finally {
      await realF1Page.close();
    }
  } finally {
    await browser.close();
  }
}
