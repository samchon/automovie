import { AutoMovieGeometryPopulationRuntime } from "@automovie/geometry";
import type { IAutoMovieCompiledInstanceSet, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

const base: IAutoMovieCompiledInstanceSet =
  AutoMovieGeometryPopulationRuntime.materializeCompiledInstanceSet({
    projectionRadii: new Map([["box", 0.5]]),
    instanceSet: {
      id: "fixtures", model: "box", count: 1, facingDeg: 0, seed: 7,
      anchor: { x: 0, y: 0, z: 0 },
      layout: { kind: "grid", rows: 1, columns: 1, spacing: { x: 1, z: 1 } },
      variation: { scale: { min: 1, max: 1.5 }, palette: ["#ffffff"], traits: [] },
    },
    world: { routes: [] },
  });

function explicit(...scales: IAutoMovieVector3[]): IAutoMovieCompiledInstanceSet {
  return {
    ...base,
    count: scales.length,
    layout: {
      kind: "explicit",
      transforms: scales.map((scale, index) => ({
        id: String(index),
        translation: { x: index, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale,
      })),
    },
  };
}

const { maximumInstanceScale } = AutoMovieGeometryPopulationRuntime;

describe("maximumInstanceScale", (): void => {
  test("takes the largest axis of an explicit layout's transforms", (): void => {
    assert.equal(
      maximumInstanceScale(explicit({ x: 1, y: 2, z: 1 }, { x: 1, y: 1, z: 3 })),
      3,
    );
  });

  test("bounds signed scales by magnitude even when a proper rotation reverses two axes", (): void => {
    assert.equal(maximumInstanceScale(explicit({ x: -7, y: -1, z: 2 })), 7);
    assert.equal(maximumInstanceScale({
      ...base,
      variation: { ...base.variation, scale3: { min: { x: -2, y: -6, z: 1 }, max: { x: -1, y: -1, z: 2 } } },
    }), 6);
  });

  test("never falls below machine epsilon for an empty explicit layout", (): void => {
    assert.equal(maximumInstanceScale(explicit()), Number.EPSILON);
  });

  test("reads a generated layout's uniform scale range or its three-axis range", (): void => {
    assert.equal(maximumInstanceScale(base), 1.5);
    assert.equal(
      maximumInstanceScale({
        ...base,
        variation: { ...base.variation, scale3: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 4, z: 2 } } },
      }),
      4,
    );
  });
});
