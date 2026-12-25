import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { prepareGarmentDistance } from "./prepareGarmentDistance";

describe("prepareGarmentDistance closed/open surface queries, touch threshold, and Float64 vs number[]", (): void => {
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

    // Float64Array vs number[] near a translated surface: Float64Array is narrowed to Float32, matching within Float32 precision.
    const zShift: number = 100.123456789;
    const translated = openPlane(zShift);
    const qArr = prepareGarmentDistance(translated, true);
    const qF64 = prepareGarmentDistance(
      { positions: Float64Array.from(translated.positions), indices: Uint32Array.from(translated.indices) },
      true,
    );
    const p: readonly [number, number, number] = [0, 0, zShift + 0.05];
    const rArr = qArr(p);
    const rF64 = qF64(p);
    assert.ok(Math.abs(rArr.gap - 0.05) < 1e-5);
    assert.ok(Math.abs(rF64.gap - 0.05) < 1e-4, `Float64 narrowed gap=${rF64.gap}`);
  });
});
