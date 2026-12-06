import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendDualSkinVertex } from "./blendDualSkinVertex";

type IQuaternion = [x: number, y: number, z: number, w: number];

type IVector = [x: number, y: number, z: number];

const IDENTITY: IQuaternion = [0, 0, 0, 1];

/** A quarter turn about +Z. */
const QUARTER: IQuaternion = [0, 0, Math.SQRT1_2, Math.SQRT1_2];

/**
 * One table entry: an unused matrix, the rotation `r` and the dual part
 * `d = t r / 2` of a rotation then a translation `t` (Kavan et al. 2008).
 */
function entry([x, y, z, w]: IQuaternion, [tx, ty, tz]: IVector): number[] {
  return [
    ...new Array<number>(16).fill(0),
    x,
    y,
    z,
    w,
    (tx * w + ty * z - tz * y) / 2,
    (ty * w + tz * x - tx * z) / 2,
    (tz * w + tx * y - ty * x) / 2,
    (-tx * x - ty * y - tz * z) / 2,
  ];
}

/** Blend a point or direction over four slots of the joints at the given entries. */
function blend(entries: number[][], slots: [number, number, number, number], weights: [number, number, number, number], v: IVector, point: boolean): number[] {
  const table: Float64Array = Float64Array.from(entries.flat());
  const out: Float64Array = new Float64Array(5).fill(-1);
  const [a, b, c, d] = slots.map((slot: number): number => slot * 24);
  blendDualSkinVertex(table, a ?? NaN, b ?? NaN, c ?? NaN, d ?? NaN, ...weights, ...v, point, out, 2);
  return [...out].map((value: number): number => Math.round(value * 1e9) / 1e9 + 0);
}

describe("blendDualSkinVertex", (): void => {
  test("applies one joint's rotation then translation to a point, and the rotation alone to a direction", (): void => {
    const turned: number[][] = [entry(QUARTER, [10, 0, 0])];
    assert.deepEqual(blend(turned, [0, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0], true), [-1, -1, 10, 1, 0]);
    assert.deepEqual(blend(turned, [0, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0], false), [-1, -1, 0, 1, 0]);
  });

  test("blends translations of unrotated joints by weight", (): void => {
    const shifted: number[][] = [entry(IDENTITY, [10, 0, 0]), entry(IDENTITY, [0, 0, 0])];
    assert.deepEqual(blend(shifted, [0, 1, 1, 1], [0.5, 0.5, 0, 0], [1, 2, 3], true), [-1, -1, 6, 2, 3]);
  });

  test("blends rotations along the shorter arc, normalising the sum", (): void => {
    // Half no turn and half a quarter turn is an eighth turn: (1, 0, 0) to (cos 45°, sin 45°, 0).
    const turns: number[][] = [entry(IDENTITY, [0, 0, 0]), entry(QUARTER, [0, 0, 0])];
    assert.deepEqual(blend(turns, [0, 1, 1, 1], [0.5, 0.5, 0, 0], [1, 0, 0], true), [-1, -1, Math.round(Math.SQRT1_2 * 1e9) / 1e9, Math.round(Math.SQRT1_2 * 1e9) / 1e9, 0]);
  });

  test("aligns an influence stored in the other hemisphere instead of cancelling it", (): void => {
    // The same 2 m shift written once with r and once with -r; unaligned, the halves would cancel.
    const antipodal: number[][] = [entry(IDENTITY, [2, 0, 0]), entry([0, 0, 0, -1], [2, 0, 0])];
    assert.deepEqual(blend(antipodal, [0, 1, 1, 1], [0.5, 0.5, 0, 0], [1, 2, 3], true), [-1, -1, 3, 2, 3]);
    // With the negated entry the heavier one, it becomes the pivot and the result is the same.
    assert.deepEqual(blend(antipodal, [0, 1, 1, 1], [0.25, 0.75, 0, 0], [1, 2, 3], true), [-1, -1, 3, 2, 3]);
  });
});
