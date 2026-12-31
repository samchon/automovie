import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { listPieceKnots } from "./listPieceKnots";

describe("the knots of everything that is known between two seconds", (): void => {
  function curve(...times: number[]): IAutoMovieStagedCurve {
    return {
      kind: "place",
      width: 3,
      times: Float64Array.from(times),
      coefficients: new Float64Array(12 * (times.length - 1)),
    };
  }

  test("are each listed once and in order, with the cuts of the caller", (): void => {
    const one = {
      movers: [{ move: { place: curve(0, 3, 10), attitude: curve(0, 7, 10) } }],
      shifts: [{ move: { place: curve(0, 1, 7, 10), attitude: curve(0, 10) } }],
      laws: [{ law: { type: "force", size: curve(0, 5, 10), in: null } }],
    } as unknown as Parameters<typeof listPieceKnots>[0];
    assert.deepEqual(listPieceKnots(one, 0, 10), [1, 3, 5, 7]);
    assert.deepEqual(listPieceKnots(one, 0, 10, [2, 3, 8, 12]), [1, 2, 3, 5, 7, 8]);
    // Both ends of the request are the business of the caller.
    assert.deepEqual(listPieceKnots(one, 3, 7), [5]);
  });
});
