import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieRecoveryImageLoft,
  IAutoMovieRecoveryImageLoftBudget,
} from "@automovie/interface";

import { recoveryReasons } from "../test/recoveryReasons";
import { compileRecoveryImageLoft } from "./compileRecoveryImageLoft";

describe("compileRecoveryImageLoft", (): void => {
  const budget: IAutoMovieRecoveryImageLoftBudget = {
    tolerance: 1e-4,
    maxCells: 20_000,
    maxVertices: 30_000,
  };

  function imageLoft(): IAutoMovieRecoveryImageLoft {
    return {
      objectId: "fixture-loft",
      frame: "fixture",
      dimensions: { widthScale: 1, depthScale: 1, heightScale: 1.5 },
      family: "aligned-elliptical-sections",
      loft: {
        spans: [
          {
            interval: { lowerY: 1, upperY: 3 },
            radiusX: [0.02, 0.02, 0.02, 0.02],
            radiusZ: [0.01, 0.01, 0.01, 0.01],
            centreX: [0, 0, 0, 0],
            centreZ: [0, 0, 0, 0],
          },
        ],
      },
    };
  }

  test("retains the lower anchor and scales the ellipse interval", (): void => {
    const outcome = compileRecoveryImageLoft(imageLoft(), budget);
    assert.ok(outcome.success && outcome.value !== null, recoveryReasons(outcome).join(" "));
    const heights: number[] = outcome.value.construction.flatMap((line) => line.points.map((point): number => point[1]));
    // A 1.5 height scale on [1, 3] keeps the lower metre and produces [1, 4].
    assert.ok(Math.abs(Math.min(...heights) - 1) <= 1e-12);
    assert.ok(Math.abs(Math.max(...heights) - 4) <= 1e-12);
  });

  test("compiles an unnamed recipe and names what is missing", (): void => {
    const named = compileRecoveryImageLoft(imageLoft(), budget);
    const outcome = compileRecoveryImageLoft({ ...imageLoft(), frame: "" }, budget);
    assert.ok(named.success && !outcome.success && outcome.type === "partial");
    assert.deepEqual(outcome.errors.map(({ path }) => path), ["$input.recipe.frame"]);
    assert.deepEqual(outcome.value, named.value);
  });

  test("scales the saved controls by any positive finite factor and refuses the rest", (): void => {
    for (const scale of [1e-3, 1e3]) {
      const recipe: IAutoMovieRecoveryImageLoft = {
        ...imageLoft(),
        dimensions: { widthScale: scale, depthScale: scale, heightScale: scale },
      };
      const outcome = compileRecoveryImageLoft(recipe, { ...budget, tolerance: budget.tolerance * scale });
      assert.ok(outcome.success && outcome.value !== null, recoveryReasons(outcome).join(" "));
      const atlas = outcome.value.model.source.model.parts[0]?.geometry;
      assert.ok(atlas?.type === "bicubic-atlas");
      assert.ok(Math.abs(atlas.controls[0]!.x / (0.02 * scale) - 1) <= 1e-12);
    }
    for (const scale of [0, -1, Infinity, NaN]) {
      const refusal = compileRecoveryImageLoft(
        { ...imageLoft(), dimensions: { widthScale: 1, depthScale: scale, heightScale: 1 } },
        budget,
      );
      assert.equal(refusal.type, "refused", String(scale));
      assert.ok(recoveryReasons(refusal)[0]!.startsWith("invalid-image-recipe"), String(scale));
    }
  });

  test("compiles with an assumed elliptic atlas control where the stated one has no meaning", (): void => {
    const sound = compileRecoveryImageLoft(imageLoft(), budget);
    assert.ok(sound.success, recoveryReasons(sound).join(" "));
    for (const [name, stated] of [["tolerance", 0], ["maxCells", 0], ["maxVertices", 2]] as const) {
      const outcome = compileRecoveryImageLoft(imageLoft(), { ...budget, [name]: stated });
      assert.ok(!outcome.success && outcome.type === "partial", name);
      assert.deepEqual(outcome.errors.map(({ path }) => path), [`$input.budget.${name}`]);
      const atlas = outcome.value.model.source.model.parts[0]?.geometry;
      assert.ok(atlas?.type === "bicubic-atlas");
      assert.equal(atlas[name], { tolerance: 0.001, maxCells: 0x7fffffff, maxVertices: 0x7fffffff }[name]);
      if (name !== "tolerance") assert.deepEqual(outcome.value.construction, sound.value.construction);
    }
  });

  test("uses budget controls without replacing saved atlas identity or coefficients", (): void => {
    const recipe: IAutoMovieRecoveryImageLoft = imageLoft();
    const configured: IAutoMovieRecoveryImageLoftBudget = { tolerance: 0.002, maxCells: 1, maxVertices: 3 };
    const conflicting = {
      ...configured,
      topologyDomain: "budget-does-not-own-identity",
      loft: {
        spans: [{ ...recipe.loft.spans[0]!, interval: { lowerY: 1, upperY: 3 }, radiusX: [4, 4, 4, 4] }],
      },
    };
    const result = compileRecoveryImageLoft(recipe, conflicting);
    assert.ok(result.success && result.value !== null, recoveryReasons(result).join(" "));
    assert.equal(result.type, "partial");
    const atlas = result.value.model.source.model.parts[0]?.geometry;
    assert.ok(atlas?.type === "bicubic-atlas");
    assert.equal(atlas.tolerance, configured.tolerance);
    assert.equal(atlas.maxCells, configured.maxCells);
    assert.equal(atlas.maxVertices, configured.maxVertices);
    assert.equal(atlas.topologyDomain, "image-loft:fixture-loft");
    assert.ok(Math.abs(atlas.controls[0]!.x - 0.02) <= 1e-12);
  });
});
