import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieVector3Tuple,
  IAutoMoviePlaneFrame,
} from "@automovie/interface";
import type { IAutoMovieRecoveryIndexedMesh } from "../contracts";

import { prepareCutExact } from "./prepareCutExact";

describe("prepareCutExact", (): void => {
  /** A closed right tetrahedron with legs of 3 mm on the axes. */
  const skin: IAutoMovieRecoveryIndexedMesh = {
    vertices: [[0, 0, 0], [3, 0, 0], [0, 3, 0], [0, 0, 3]],
    triangles: [[0, 2, 1], [0, 1, 3], [0, 3, 2], [1, 2, 3]],
    canon: Int32Array.of(0, 1, 2, 3),
  };
  const heights: number[] = skin.vertices.map((p: AutoMovieVector3Tuple): number => p[2]);
  const frame: IAutoMoviePlaneFrame = { origin: [0, 0, 0], n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] };

  test("answers repeated levels from one admitted height chart", (): void => {
    const cut = prepareCutExact(skin, heights);
    const low = cut(frame, 1);
    const high = cut(frame, 2);
    assert.deepEqual([low.length, low[0].closed, low[0].pts.length], [1, true, 3]);
    assert.deepEqual([high.length, high[0].closed, high[0].pts.length], [1, true, 3]);
    // The section shrinks linearly to the apex: a leg of 3 - level on each axis.
    const extent = (contour: (typeof low)[number]): number => Math.max(...contour.pts.map((point): number => point.p[0]));
    assert.ok(Math.abs(extent(low[0]) - 2) <= 1e-12 && Math.abs(extent(high[0]) - 1) <= 1e-12);
    assert.deepEqual(cut(frame, 1), low, "a repeated level reproduces its contour");
  });

  test("retains the emitting faces only when asked", (): void => {
    const plain = prepareCutExact(skin, heights)(frame, 1);
    const retained = prepareCutExact(skin, heights, true)(frame, 1);
    assert.equal(plain[0].exactSourceTriangleIds, undefined);
    assert.deepEqual([...(retained[0].exactSourceTriangleIds ?? [])].sort(), [1, 2, 3]);
  });

  test("refuses a misaligned chart, an invalid canonical address and an outside face address", (): void => {
    assert.throws(() => prepareCutExact(skin, heights.slice(1)), /does not align with source positions/u);
    assert.throws(
      () => prepareCutExact({ ...skin, canon: Int32Array.of(0, 1, 2, 4) }, heights),
      /valid canonical source addresses/u,
    );
    assert.throws(
      () => prepareCutExact({ ...skin, triangles: [[0, 2, 1], [0, 1, 4]] }, heights),
      /face addresses do not align/u,
    );
  });
});
