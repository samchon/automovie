import type {
  IAutoMovieRecoverySupportLoft,
  IAutoMovieRecoverySupportLoftBudget,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compileRecoverySupportLoft } from "./compileRecoverySupportLoft";

describe("compileRecoverySupportLoft", (): void => {
  const budget: IAutoMovieRecoverySupportLoftBudget = {
    tolerance: 1e-6,
    maxPlanes: 4,
    maxEvents: 0,
    maxCells: 4,
    maxVertices: 16,
    minimumDirectionSine: 1e-6,
  };

  // Persisted legacy recipes represent their height interval with two numbers.
  function supportLoft(): IAutoMovieRecoverySupportLoft {
    return JSON.parse(
      JSON.stringify({
        objectId: "legacy-loft",
        frame: "fixture",
        dimensions: { widthScale: 1, depthScale: 1, heightScale: 1.5 },
        family: "finite-view-convex-support",
        coverage: {
          endCaps: "unobserved",
          interior: "unobserved",
          cameras: "supplied",
          lateralSurface: "inferred-finite-view-convex-support",
          hiddenConcavities: "unobserved",
          enclosure: "not-certified",
        },
        loft: {
          planes: [
            { id: "right", normal: [1, 0] },
            { id: "front", normal: [0, 1] },
            { id: "left", normal: [-1, 0] },
            { id: "back", normal: [0, -1] },
          ],
          spans: [
            {
              interval: [1, 3],
              offsets: [
                [2, 2, 2, 2],
                [1, 1, 1, 1],
                [1, 1, 1, 1],
                [1, 1, 1, 1],
              ],
            },
          ],
        },
      }),
    );
  }

  test("retains the lower anchor and scales a legacy support interval", (): void => {
    const outcome = compileRecoverySupportLoft(supportLoft(), budget);
    assert.ok("value" in outcome, outcome.diagnostics.join(" "));
    assert.equal(outcome.operator, "image-support-loft-v1");
    const heights: number[] = outcome.value.construction.flatMap((line) => line.points.map((point): number => point[1]));
    // A 1.5 height scale on [1, 3] keeps the lower metre and produces [1, 4].
    assert.ok(Math.abs(Math.min(...heights) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.max(...heights) - 4) <= 1e-12);
  });

  test("refuses unnamed recipes, out-of-range scales, small plane budgets and non-unit normals", (): void => {
    const recipe: IAutoMovieRecoverySupportLoft = supportLoft();
    const refusals: readonly [IAutoMovieRecoverySupportLoft, IAutoMovieRecoverySupportLoftBudget, RegExp][] = [
      [{ ...recipe, objectId: " " }, budget, /invalid-support-recipe: named object/u],
      [{ ...recipe, dimensions: { ...recipe.dimensions, widthScale: 5 } }, budget, /independent scales/u],
      [recipe, { ...budget, maxPlanes: 2 }, /plane budget required/u],
      [recipe, { ...budget, maxPlanes: 3 }, /plane budget required/u],
      [
        { ...recipe, loft: { ...recipe.loft, planes: [...recipe.loft.planes.slice(1), { id: "slant", normal: [1, 1] }] } },
        budget,
        /plane normals must already be unit vectors/u,
      ],
    ];
    for (const [invalid, limits, diagnostic] of refusals) {
      const refusal = compileRecoverySupportLoft(invalid, limits);
      assert.equal(refusal.success, false);
      assert.equal(refusal.type, "refused");
      assert.match(refusal.diagnostics[0]!, diagnostic);
    }
  });
});
