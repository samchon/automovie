import { AutoMovieEngineGeometry } from "@automovie/engine";
import type { IAutoMovieCreateEllipticLoftAtlas } from "@automovie/interface";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileRecoveryAtlas } from "./compileRecoveryAtlas";

test("retains the authored atlas and transfers the Engine mesh receipt with its original ranges", (): void => {
  const input: IAutoMovieCreateEllipticLoftAtlas.IInput = {
    topologyDomain: "recovery-atlas-receipt",
    tolerance: 0.02,
    maxCells: 512,
    maxVertices: 2048,
    loft: {
      spans: [
        {
          interval: { lowerY: 0, upperY: 1 },
          centreX: [0, 0, 0, 0],
          centreZ: [0, 0, 0, 0],
          radiusX: [0.2, 0.2, 0.2, 0.2],
          radiusZ: [0.1, 0.1, 0.1, 0.1],
        },
      ],
    },
  };
  const { geometry } = AutoMovieEngineGeometry.createEllipticLoftAtlas(input);
  const expected = AutoMovieEngineGeometry.realizeBicubicAtlas64(geometry);
  const result = compileRecoveryAtlas(geometry);

  // One span has one retained patch per quadrant.
  assert.equal(geometry.patches.length, 4);
  assert.ok((expected.mesh.indices?.length ?? 0) > 0);
  assert.strictEqual(result.recipeModel.parts[0]?.geometry, geometry);
  assert.deepStrictEqual(result.primitiveRanges, expected.primitiveRanges);
  assert.deepStrictEqual(result.realization, {
    complete: expected.complete,
    approximationQualified: expected.approximationQualified,
    diagnostics: expected.diagnostics,
    counts: expected.counts,
  });
  assert.deepStrictEqual(result.compiledModel.parts[0]?.geometry, {
    type: "mesh",
    mesh: expected.mesh,
  });
});
