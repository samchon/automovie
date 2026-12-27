import type {
  IAutoMovieStagedBody,
  IAutoMovieStagedCurve,
  IAutoMovieStagedPlacement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { listMovingBodies } from "./listMovingBodies";

/** A scalar curve of one piece for each row of coefficients. */
function curve(...pieces: readonly (readonly [number, number, number, number])[]): IAutoMovieStagedCurve {
  return {
    kind: "scalar", width: 1,
    times: Float64Array.from({ length: pieces.length + 1 }, (_, i): number => i),
    coefficients: Float64Array.from(pieces.flat()),
  };
}

function body(id: string, coordinates: readonly number[], placement: Pick<IAutoMovieStagedPlacement, "type" | "place" | "attitude">): IAutoMovieStagedBody {
  return {
    id, coordinates: Int32Array.from(coordinates),
    placements: [{ interval: { start: 0, end: 2 }, ...placement }],
  } as unknown as IAutoMovieStagedBody;
}

test("counts a body whose joints or own root change, and neither a set nor what is held", (): void => {
  const curves: readonly IAutoMovieStagedCurve[] = [
    curve([1, 0, 0, 0], [1, 0, 0, 0]),
    curve([1, 0, 0, 0], [2, 0, 0, 0]),
    curve([0, 0.5, 0, 0]),
    { ...curve([1, 0, 0, 0]), repeats: { count: 3, rise: Float64Array.of(4) } },
  ];
  const bodies: readonly IAutoMovieStagedBody[] = [
    body("floor", [-1, 0], { type: "free", place: 0, attitude: 0 }),
    body("horse", [-1, 2], { type: "free", place: 0, attitude: 0 }),
    body("cart", [], { type: "free", place: 1, attitude: 0 }),
    body("wheel", [3], { type: "free", place: 0, attitude: 0 }),
    body("cup", [], { type: "held", place: 2, attitude: 0 }),
  ];
  assert.deepEqual(listMovingBodies({ bodies, curves }).map(({ id }): string => id), ["horse", "cart", "wheel"]);
});

test("each shared coordinate is read once for the motion that owns it", () => {
  for (const count of [8, 16]) {
    const bodies = Array.from({ length: count }, (_, i) =>
      body(String(i), [0], { type: "free", place: 0, attitude: 0 }));
    let reads: number = 0;
    for (const speed of [0, 1]) {
      const curves = [curve([0, speed, 0, 0])];
      const first = curves[0]!;
      Object.defineProperty(curves, "0", { get() { ++reads; return first; } });
      assert.deepEqual(listMovingBodies({ bodies, curves }), speed === 0 ? [] : bodies);
    }
    assert.equal(reads, 2);
  }
});
