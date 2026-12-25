import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoverySupportLoft,
  IAutoMovieRecoverySupportLoftBudget,
} from "@automovie/interface";

import { recoveryReasons } from "../test/recoveryReasons";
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

  function supportLoft(): IAutoMovieRecoverySupportLoft {
    return {
      objectId: "fixture-loft",
      frame: "fixture",
      dimensions: { widthScale: 1, depthScale: 1, heightScale: 1.5 },
      family: "finite-view-convex-support",
      loft: {
        planes: [
          { id: "right", normal: [1, 0] },
          { id: "front", normal: [0, 1] },
          { id: "left", normal: [-1, 0] },
          { id: "back", normal: [0, -1] },
        ],
        spans: [
          {
            interval: { lowerY: 1, upperY: 3 },
            offsets: [
              [2, 2, 2, 2],
              [1, 1, 1, 1],
              [1, 1, 1, 1],
              [1, 1, 1, 1],
            ],
          },
        ],
      },
    };
  }

  test("retains the lower anchor and scales the support interval", (): void => {
    const outcome = compileRecoverySupportLoft(supportLoft(), budget);
    assert.ok(outcome.success && outcome.value !== null, recoveryReasons(outcome).join(" "));
    assert.equal(outcome.operator, "image-support-loft-v1");
    const heights: number[] = outcome.value.construction.flatMap((line) => line.points.map((point): number => point[1]));
    // A 1.5 height scale on [1, 3] keeps the lower metre and produces [1, 4].
    assert.ok(Math.abs(Math.min(...heights) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.max(...heights) - 4) <= 1e-12);
  });

  test("scales the support offsets by factors far from one", (): void => {
    const recipe: IAutoMovieRecoverySupportLoft = supportLoft();
    const outcome = compileRecoverySupportLoft(
      { ...recipe, dimensions: { widthScale: 1000, depthScale: 1, heightScale: 1.5 } },
      budget,
    );
    assert.ok(outcome.success && outcome.value !== null, recoveryReasons(outcome).join(" "));
    const widths: number[] = outcome.value.construction.flatMap((line) => line.points.map((point): number => point[0]));
    // The right plane stands at x = 2 and the left one at x = -1.
    assert.ok(Math.abs(Math.max(...widths) - 2000) <= 1e-9);
    assert.ok(Math.abs(Math.min(...widths) + 1000) <= 1e-9);
  });

  test("keeps the planes of an unnamed recipe and of normals of another length", (): void => {
    const recipe: IAutoMovieRecoverySupportLoft = supportLoft();
    const original = compileRecoverySupportLoft(recipe, budget);
    assert.ok(original.success, recoveryReasons(original).join(" "));
    const unnamed = compileRecoverySupportLoft({ ...recipe, objectId: " " }, budget);
    assert.ok(!unnamed.success && unnamed.type === "partial");
    assert.deepEqual(unnamed.errors.map(({ path }) => path), ["$input.recipe.objectId"]);
    assert.equal(unnamed.value.model.id, "unnamed-object");
    assert.deepEqual(unnamed.value.construction, original.value.construction);
    // 2 x <= 4 is the same plane as x <= 2.
    const [span] = recipe.loft.spans;
    const doubled = compileRecoverySupportLoft({
      ...recipe,
      loft: {
        planes: [{ id: "right", normal: [2, 0] }, ...recipe.loft.planes.slice(1)],
        spans: [{ ...span!, offsets: [[4, 4, 4, 4], ...span!.offsets.slice(1)] }],
      },
    }, budget);
    assert.ok(doubled.success, recoveryReasons(doubled).join(" "));
    assert.deepEqual(doubled.value.construction, original.value.construction);
  });

  test("refuses scales that are not positive, small plane budgets and planes without a normal", (): void => {
    const recipe: IAutoMovieRecoverySupportLoft = supportLoft();
    const refusals: readonly [IAutoMovieRecoverySupportLoft, IAutoMovieRecoverySupportLoftBudget, RegExp][] = [


      [{ ...recipe, dimensions: { ...recipe.dimensions, widthScale: 0 } }, budget, /independent scales/u],
      [recipe, { ...budget, maxPlanes: 3 }, /plane budget required/u],
      [
        { ...recipe, loft: { ...recipe.loft, planes: [...recipe.loft.planes.slice(1), { id: "none", normal: [0, 0] }] } },
        budget,
        /plane without a normal/u,
      ],
    ];
    for (const [invalid, limits, diagnostic] of refusals) {
      const refusal = compileRecoverySupportLoft(invalid, limits);
      assert.equal(refusal.success, false);
      assert.equal(refusal.type, "refused");
      assert.match(recoveryReasons(refusal)[0]!, diagnostic);
    }
  });

  test("compiles without a cap that has no meaning and names it", (): void => {
    const sound = compileRecoverySupportLoft(supportLoft(), budget);
    assert.ok(sound.success, recoveryReasons(sound).join(" "));
    for (const [name, stated] of [["maxPlanes", 2], ["maxEvents", -1], ["maxCells", 0], ["maxVertices", 2]] as const) {
      const outcome = compileRecoverySupportLoft(supportLoft(), { ...budget, [name]: stated });
      assert.ok(!outcome.success && outcome.type === "partial", name);
      assert.deepEqual(outcome.errors.map(({ path }) => path), [`$input.budget.${name}`]);
      assert.deepEqual(outcome.value, sound.value, name);
    }
  });
});
