import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareGarmentDistance } from "./prepareGarmentDistance";

describe("prepareGarmentDistance closed/open surface queries, touch threshold, and Float64 vs number[]", (): void => {
  test("touching fans with independent indices keep each face normal", () => {
    const surface = {
      positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1],
      indices: [0, 1, 2, 3, 4, 5],
      incidence: "indices" as const,
    };
    const read = prepareGarmentDistance(surface, true);
    for (const [point, axis] of [[[0.25, 0.25, 0], 2], [[-0.25, 0, 0.25], 1]] as const) {
      const hit = read(point);
      assert.ok(Math.abs(hit.gap) <= Number.EPSILON);
      assert.ok(Math.abs(hit.normal[axis] - 1) <= Number.EPSILON);
    }
  });

  /** Closed unit cube spanning [-1, 1]^3 with outward normals. */
  function closedUnitBox() {
    const positions: number[] = [
      -1, -1, -1,
      1, -1, -1,
      1, 1, -1,
      -1, 1, -1,
      -1, -1, 1,
      1, -1, 1,
      1, 1, 1,
      -1, 1, 1,
    ];
    const indices: number[] = [
      // +Z (z = 1)
      4, 5, 6, 4, 6, 7,
      // -Z (z = -1)
      0, 2, 1, 0, 3, 2,
      // +X (x = 1)
      1, 2, 6, 1, 6, 5,
      // -X (x = -1)
      0, 4, 7, 0, 7, 3,
      // +Y (y = 1)
      3, 7, 6, 3, 6, 2,
      // -Y (y = -1)
      0, 1, 5, 0, 5, 4,
    ];
    return { positions, indices };
  }

  /** Open single-sided square lying on z = 0 with +Z normal. */
  function openPlane(zOffset: number = 0) {
    return {
      positions: [
        -1, -1, zOffset,
        1, -1, zOffset,
        1, 1, zOffset,
        -1, 1, zOffset,
      ],
      indices: [0, 1, 2, 0, 2, 3],
    };
  }

  test("returns exact signed gaps (-0.1, 0, +0.1), unit outward +Z, at + gap*out === point above TOUCH, and finite normal at/below 1e-6", (): void => {
    const query = prepareGarmentDistance(closedUnitBox(), false);

    // Inside at z = 0.9 -> gap = -0.1, outward normal = +Z, at + gap*out === point.
    const inside = query([0, 0, 0.9]);
    assert.ok(Math.abs(inside.gap - -0.1) < 1e-6, `inside gap=${inside.gap}`);
    assert.ok(Math.abs(inside.out[2]! - 1) < 1e-6 && Math.hypot(inside.out[0]!, inside.out[1]!) < 1e-6);
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(inside.at[k]! + inside.gap * inside.out[k]! - [0, 0, 0.9][k]!) < 1e-6);

    // On surface at z = 1.0 (distance <= TOUCH = 1e-6) -> gap = 0, out equals finite unit normal +Z.
    const onSurf = query([0, 0, 1.0]);
    assert.ok(Math.abs(onSurf.gap) < 1e-6);
    assert.deepEqual(onSurf.out, onSurf.normal);
    assert.ok(Math.abs(onSurf.out[2]! - 1) < 1e-6);
    for (let k: number = 0; k < 3; ++k) assert.ok(Number.isFinite(onSurf.out[k]!));

    // Sub-TOUCH offset (5e-7) also falls back cleanly to surface normal without NaN/amplification.
    const subTouch = query([0, 0, 1 + 5e-7]);
    assert.deepEqual(subTouch.out, subTouch.normal);
    for (let k: number = 0; k < 3; ++k) assert.ok(Number.isFinite(subTouch.out[k]!));

    // Outside at z = 1.1 -> gap = +0.1, outward normal = +Z, at + gap*out === point.
    const outside = query([0, 0, 1.1]);
    assert.ok(Math.abs(outside.gap - 0.1) < 1e-6, `outside gap=${outside.gap}`);
    assert.ok(Math.abs(outside.out[2]! - 1) < 1e-6);
    for (let k: number = 0; k < 3; ++k)
      assert.ok(Math.abs(outside.at[k]! + outside.gap * outside.out[k]! - [0, 0, 1.1][k]!) < 1e-6);

    // Repeated query order independence: querying outside -> inside -> outside matches initial results.
    const insideAgain = query([0, 0, 0.9]);
    assert.equal(insideAgain.gap, inside.gap);
    assert.deepEqual(insideAgain.out, inside.out);
  });

  test("returns nonnegative gaps on both sides of an open oriented plane and handles Float64Array vs number[] inputs", (): void => {
    const plane = openPlane(0);
    const openQuery = prepareGarmentDistance(plane, true);
    const above = openQuery([0, 0, 0.2]);
    const below = openQuery([0, 0, -0.2]);
    assert.ok(Math.abs(above.gap - 0.2) < 1e-6, `above gap=${above.gap}`);
    assert.ok(Math.abs(below.gap - 0.2) < 1e-6, `below gap=${below.gap} must be nonnegative without enclosure`);

    // Open plane rejected by closed signed-mesh query; opposing signed-nearest (< 0) and winding (inside=false) stays nonnegative.
    assert.throws(() => prepareGarmentDistance(plane, false));
    const opposingQuery = prepareGarmentDistance(plane, true, {
      createSignedMeshQuery: (() => () => ({
        point: [0, 0, 0],
        normal: [0, 0, 1],
        distance: 0.2,
        signedDistance: -0.2,
        triangleIndex: 0,
      })) as never,
      createMeshWindingQuery: (() => () => ({ winding: 0, inside: false })) as never,
    });
    assert.ok(Math.abs(opposingQuery([0, 0, -0.2]).gap - 0.2) < 1e-12, "opposing signed-nearest and winding must stay nonnegative");

    // Float64Array vs number[] precision: box top z = 1 + 2^-25, query at z = 1 + 2^-26 must yield exact -2^-26 for both.
    const boxHi = closedUnitBox();
    // 2^-26, written as a quotient of whole numbers.
    const half: number = 1 / 67_108_864;
    const topZ: number = 1 + 2 * half;
    for (let i: number = 2; i < boxHi.positions.length; i += 3)
      if (boxHi.positions[i]! > 0) boxHi.positions[i] = topZ;
    const qHiArr = prepareGarmentDistance(boxHi, false);
    const qHiF64 = prepareGarmentDistance(
      { positions: Float64Array.from(boxHi.positions), indices: Uint32Array.from(boxHi.indices) },
      false,
    );
    const probe: readonly [number, number, number] = [0, 0, 1 + half];
    const rHiArr = qHiArr(probe);
    const rHiF64 = qHiF64(probe);
    assert.ok(Math.abs(rHiArr.gap + half) < 1e-12, `arr gap=${rHiArr.gap}`);
    assert.ok(Math.abs(rHiF64.gap + half) < 1e-12, `f64 gap=${rHiF64.gap}`);
  });
});
