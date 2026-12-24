import { build } from "esbuild";
import assert from "node:assert/strict";
import * as path from "node:path";
import { chromium, type Browser, type Page } from "playwright";

import type { ISparseMorphWebGL2Report } from "../../internal/skin/ISparseMorphWebGL2Report";

/**
 * Read the WebGL2 skinning shader's float output for both blend methods and
 * verify multi-region CSR sparse morphs, normal deltas, shadow/wear/outline
 * passes, live parity within 1e-6 m after `applyShape`, and GPU memory that
 * 1,000 updates leave unchanged.
 *
 * The memory of the morphs follows from the vertices they move. A frame that
 * moves only the pose uploads no vertices, and an `applyShape` uploads what it
 * says it rewrote. The time of an update is measured by the
 * [skin benchmark](../../benchmarks/skin/measure.cts).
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
      sparse.lod60kLeastMorphBytes <= sparse.lod60kMorphBytes &&
        sparse.lod60kMorphBytes < sparse.lod60kMostMorphBytes,
      `60k-vertex sparse morphs take ${sparse.lod60kMorphBytes} B, outside [${sparse.lod60kLeastMorphBytes}, ${sparse.lod60kMostMorphBytes}) B of their entries`,
    );
    assert.equal(
      sparse.poseUploads.buffers,
      0,
      "A moved pose uploads vertices again",
    );
    assert.ok(sparse.writtenRestBytes > 0 && sparse.writtenMorphBytes > 0);
    assert.equal(sparse.shapeUploads.buffers, sparse.writtenRestBytes);
    assert.equal(
      sparse.shapeUploads.textures,
      sparse.poseUploads.textures + sparse.writtenMorphBytes,
    );
  } finally {
    await browser.close();
  }
}
