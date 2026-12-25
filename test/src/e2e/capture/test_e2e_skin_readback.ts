import assert from "node:assert/strict";
import * as path from "node:path";

import { bundleForBrowser } from "../../internal/bundleForBrowser";
import { runOnSoftwareGpu } from "../../internal/render/runOnSoftwareGpu";
import { GPU_SKIN_ERROR } from "../../internal/skin/GPU_SKIN_ERROR";
import type { ISparseMorphWebGL2Report } from "../../internal/skin/ISparseMorphWebGL2Report";

/**
 * Read the WebGL2 skinning shader's float output for both blend methods and
 * verify multi-region CSR sparse morphs, normal deltas, shadow/wear/outline
 * passes, live parity with the CPU after `applyShape`, and GPU memory that
 * 1,000 updates leave unchanged.
 *
 * The memory of the morphs follows from the vertices they move. A frame that
 * moves only the pose uploads no vertices, and an `applyShape` uploads what it
 * says it rewrote. The time of an update is measured by the
 * [skin benchmark](../../benchmarks/skin/measure.cts).
 */
export async function test_e2e_skin_readback(): Promise<void> {
  const skin: string = path.resolve(__dirname, "../../internal/skin");
  const skinScript: string = await bundleForBrowser(
    path.join(skin, "checkSkinReadback.ts"),
    "SkinFixture",
  );
  const sparseScript: string = await bundleForBrowser(
    path.join(skin, "checkSparseMorphWebGL2.ts"),
    "SparseMorphFixture",
  );
  await runOnSoftwareGpu([skinScript, sparseScript], async (
    page,
  ): Promise<void> => {
    const { errors, expected }: { errors: number[]; expected: number } =
      await page.evaluate<{ errors: number[]; expected: number }>(
        "SkinFixture.checkSkinReadback()",
      );
    assert.equal(errors.length, expected);
    const maximum: number = errors.reduce(
      (a: number, b: number): number => Math.max(a, b),
      0,
    );
    assert.ok(maximum <= GPU_SKIN_ERROR, `GPU discrepancy reached ${maximum} metres`);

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
      sparse.unskinnedCloneError <= GPU_SKIN_ERROR,
      `Unskinned cloned sparse morph vertex error reached ${sparse.unskinnedCloneError} m`,
    );
    assert.ok(
      sparse.maxInitialGpuError <= GPU_SKIN_ERROR,
      `Multi-region initial GPU error reached ${sparse.maxInitialGpuError} m`,
    );
    assert.ok(
      sparse.maxPostApplyShapeGpuError <= GPU_SKIN_ERROR,
      `Post-applyShape GPU vs CPU error reached ${sparse.maxPostApplyShapeGpuError} m`,
    );
    assert.ok(
      sparse.maxPostApplyShapeVsFreshError <= GPU_SKIN_ERROR,
      `Post-applyShape GPU vs fresh model error reached ${sparse.maxPostApplyShapeVsFreshError} m`,
    );
    assert.ok(
      sparse.maxMorphDeltasOnlyGpuError <= GPU_SKIN_ERROR,
      `morphDeltas-only GPU parity error reached ${sparse.maxMorphDeltasOnlyGpuError} m`,
    );
    assert.ok(
      sparse.maxDenseMultiTargetGpuError <= GPU_SKIN_ERROR,
      `16-target head-height 8-slot DQ GPU error reached ${sparse.maxDenseMultiTargetGpuError} m`,
    );
    assert.ok(
      sparse.maxNormalReadbackGpuError <= NORMAL_ERROR,
      `16-target RGBA16F normal readback GPU error reached ${sparse.maxNormalReadbackGpuError}`,
    );
    assert.equal(sparse.memoryGeometriesStep999, sparse.memoryGeometriesStep0);
    assert.equal(sparse.memoryTexturesStep999, sparse.memoryTexturesStep0);
    assert.ok(sparse.preparedMorphBytes > 0);
    assert.equal(sparse.groupMorphBytes, sparse.preparedMorphBytes);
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
  });
}

/**
 * Length by which a normal may differ that adds up changes stored in half
 * precision. It turns the normal by less than 0.006 degrees, which no shading
 * shows.
 */
const NORMAL_ERROR: number = 1e-4;
