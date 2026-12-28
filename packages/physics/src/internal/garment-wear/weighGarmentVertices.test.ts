import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { weighGarmentVertices } from "./weighGarmentVertices";

describe("weighGarmentVertices", (): void => {
  test("accumulates ply-weighted vertex areas without slicing triangle tuples per face", (): void => {
    const flat = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 0, y: 3 },
      { x: 2, y: 3 },
    ];
    let sliceCalls: number = 0;
    const rawIndices: number[] = [0, 1, 2, 1, 3, 2];
    const watchedIndices: number[] = new Proxy(rawIndices, {
      get(target: number[], prop: string | symbol): unknown {
        if (prop === "slice") {
          return (...args: Parameters<number[]["slice"]>): number[] => {
            ++sliceCalls;
            return target.slice(...args);
          };
        }
        return Reflect.get(target, prop, target);
      },
    });
    const plies: number[] = [1, 2, 3, 3];
    const areas: Float64Array = weighGarmentVertices({
      flat,
      indices: watchedIndices,
      plies,
    });
    assert.equal(sliceCalls, 0);
    // Triangle (0,1,2): area = 3, mean plies = (1+2+3)/3 = 2 -> 6 total -> 2 per corner.
    // Triangle (1,3,2): area = 3, mean plies = (2+3+3)/3 = 8/3 -> 8 total -> 8/3 per corner.
    assert.ok(Math.abs(areas[0]! - 2) < 1e-12);
    assert.ok(Math.abs(areas[1]! - (2 + 8 / 3)) < 1e-12);
    assert.ok(Math.abs(areas[2]! - (2 + 8 / 3)) < 1e-12);
    assert.ok(Math.abs(areas[3]! - 8 / 3) < 1e-12);
  });
});
