import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieCompiledInstanceSet } from "@automovie/interface";

import { maximumInstanceScale } from "./maximumInstanceScale";

function set(value: unknown): IAutoMovieCompiledInstanceSet {
  return value as IAutoMovieCompiledInstanceSet;
}

describe("maximumInstanceScale", (): void => {
  test("takes the largest axis of an explicit layout's transforms", (): void => {
    const scale = (x: number, y: number, z: number): object => ({ scale: { x, y, z } });
    assert.equal(
      maximumInstanceScale(set({ layout: { kind: "explicit", transforms: [scale(1, 2, 1), scale(1, 1, 3)] } })),
      3,
    );
  });

  test("never falls below machine epsilon for an empty explicit layout", (): void => {
    assert.equal(maximumInstanceScale(set({ layout: { kind: "explicit", transforms: [] } })), Number.EPSILON);
  });

  test("reads a generated layout's uniform scale range or its three-axis range", (): void => {
    assert.equal(maximumInstanceScale(set({ layout: { kind: "grid" }, variation: { scale: { max: 1.5 } } })), 1.5);
    assert.equal(
      maximumInstanceScale(
        set({ layout: { kind: "grid" }, variation: { scale: { max: 1.5 }, scale3: { max: { x: 1, y: 4, z: 2 } } } }),
      ),
      4,
    );
  });
});
