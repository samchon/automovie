import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledInstanceSet } from "@automovie/interface";

import { maximumInstanceScale } from "./maximumInstanceScale";

function set(value: unknown): IAutoMovieCompiledInstanceSet {
  return value as IAutoMovieCompiledInstanceSet;
}

describe("maximumInstanceScale", (): void => {
  test("takes the largest axis of an explicit layout's transforms", (): void => {
    function scale(x: number, y: number, z: number): object {
      return { scale: { x, y, z } };
    }
    assert.equal(
      maximumInstanceScale(set({ layout: { kind: "explicit", transforms: [scale(1, 2, 1), scale(1, 1, 3)] } })),
      3,
    );
  });

  test("bounds signed scales by magnitude even when a proper rotation reverses two axes", (): void => {
    assert.equal(maximumInstanceScale(set({
      layout: { kind: "explicit", transforms: [{ scale: { x: -7, y: -1, z: 2 } }] },
    })), 7);
    assert.equal(maximumInstanceScale(set({
      layout: { kind: "grid" },
      variation: { scale3: { min: { x: -2, y: -6, z: 1 }, max: { x: -1, y: -1, z: 2 } } },
    })), 6);
  });

  test("never falls below machine epsilon for an empty explicit layout", (): void => {
    assert.equal(maximumInstanceScale(set({ layout: { kind: "explicit", transforms: [] } })), Number.EPSILON);
  });

  test("reads a generated layout's uniform scale range or its three-axis range", (): void => {
    assert.equal(maximumInstanceScale(set({ layout: { kind: "grid" }, variation: { scale: { min: 1, max: 1.5 } } })), 1.5);
    assert.equal(
      maximumInstanceScale(
        set({ layout: { kind: "grid" }, variation: { scale: { min: 1, max: 1.5 }, scale3: { min: { x: 1, y: 1, z: 1 }, max: { x: 1, y: 4, z: 2 } } } }),
      ),
      4,
    );
  });
});
