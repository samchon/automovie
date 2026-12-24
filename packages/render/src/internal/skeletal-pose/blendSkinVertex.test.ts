import assert from "node:assert/strict";
import { describe, test } from "vitest";
import * as THREE from "three";

import { SKIN_JOINT_STRIDE } from "./SKIN_JOINT_STRIDE";
import { blendSkinVertex } from "./blendSkinVertex";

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

/** Blend by the listed joints of a table whose entries lie one stride apart. */
function blend(
  table: number[][],
  influences: [joint: number, weight: number][],
  v: IVector,
  method: "linear" | "dual",
  point: boolean = true,
): number[] {
  const out: Float64Array = new Float64Array(5).fill(-1);
  // A foreign influence on either side proves that only the range is read.
  const all: [number, number][] = [[0, 9], ...influences, [0, 9]];
  blendSkinVertex(
    Float64Array.from(table.flat()),
    Int32Array.from(all, ([joint]: [number, number]): number => joint * SKIN_JOINT_STRIDE),
    Float64Array.from(all, ([, weight]: [number, number]): number => weight),
    1,
    all.length - 1,
    method === "dual",
    ...v,
    point,
    out,
    2,
    null,
  );
  assert.deepEqual([...out.slice(0, 2)], [-1, -1]);
  return [...out.slice(2)].map((value: number): number => Math.round(value * 1e9) / 1e9 + 0);
}

function matrix(value: THREE.Matrix4): number[] {
  return [...value.elements, ...new Array<number>(SKIN_JOINT_STRIDE - 16).fill(0)];
}

/** Identity, 10 m along +X, a scale of two and a quarter turn about +Z. */
const MATRICES: number[][] = [
  matrix(new THREE.Matrix4()),
  matrix(new THREE.Matrix4().makeTranslation(10, 0, 0)),
  matrix(new THREE.Matrix4().makeScale(2, 2, 2)),
  matrix(new THREE.Matrix4().makeRotationZ(Math.PI / 2)),
];

describe("blendSkinVertex", (): void => {
  test("sums each joint's image of a point by its weight, for any number of joints", (): void => {
    assert.deepEqual(blend(MATRICES, [[1, 1]], [1, 2, 3], "linear"), [11, 2, 3]);
    assert.deepEqual(blend(MATRICES, [[0, 0.5], [1, 0.5]], [1, 2, 3], "linear"), [6, 2, 3]);
    assert.deepEqual(
      blend(MATRICES, [0, 1, 2, 3].map((joint: number): [number, number] => [joint, 0.25]), [1, 0, 0], "linear"),
      [3.5, 0.25, 0],
    );
    assert.deepEqual(
      blend(MATRICES, Array.from({ length: 20 }, (_: unknown, k: number): [number, number] => [k % 2, 0.05]), [1, 2, 3], "linear"),
      [6, 2, 3],
    );
    assert.deepEqual(blend(MATRICES, [], [1, 2, 3], "linear"), [0, 0, 0]);
  });

  test("moves a direction without the translation", (): void => {
    assert.deepEqual(blend(MATRICES, [[1, 0.5], [2, 0.5]], [1, 2, 3], "linear", false), [1.5, 3, 4.5]);
  });

  test("applies one joint's rotation then translation to a point, and the rotation alone to a direction", (): void => {
    const turned: number[][] = [entry(QUARTER, [10, 0, 0])];
    assert.deepEqual(blend(turned, [[0, 1]], [1, 0, 0], "dual"), [10, 1, 0]);
    assert.deepEqual(blend(turned, [[0, 1]], [1, 0, 0], "dual", false), [0, 1, 0]);
  });

  test("blends translations of unrotated joints by weight", (): void => {
    const shifted: number[][] = [entry(IDENTITY, [10, 0, 0]), entry(IDENTITY, [0, 0, 0])];
    assert.deepEqual(blend(shifted, [[0, 0.5], [1, 0.5]], [1, 2, 3], "dual"), [6, 2, 3]);
  });

  test("blends rotations along the shorter arc, normalising the sum", (): void => {
    // Half no turn and half a quarter turn is an eighth turn: (1, 0, 0) to (cos 45°, sin 45°, 0).
    const turns: number[][] = [entry(IDENTITY, [0, 0, 0]), entry(QUARTER, [0, 0, 0])];
    assert.deepEqual(blend(turns, [[0, 0.5], [1, 0.5]], [1, 0, 0], "dual"), [Math.round(Math.SQRT1_2 * 1e9) / 1e9, Math.round(Math.SQRT1_2 * 1e9) / 1e9, 0]);
  });

  test("aligns an influence stored in the other hemisphere instead of cancelling it", (): void => {
    // The same 2 m shift written once with r and once with -r; unaligned, the halves would cancel.
    const antipodal: number[][] = [entry(IDENTITY, [2, 0, 0]), entry([0, 0, 0, -1], [2, 0, 0])];
    assert.deepEqual(blend(antipodal, [[0, 0.5], [1, 0.5]], [1, 2, 3], "dual"), [3, 2, 3]);
    // With the negated entry first, it becomes the pivot and the result is the same.
    assert.deepEqual(blend(antipodal, [[1, 0.75], [0, 0.25]], [1, 2, 3], "dual"), [3, 2, 3]);
  });

  test("averages stretched images before the rigid blend of a point", (): void => {
    const table: Float64Array = Float64Array.from([entry(IDENTITY, [0, 0, 0]), entry(IDENTITY, [4, 0, 0])].flat());
    const stretch: Float64Array = Float64Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 3, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 2);
    const out: Float64Array = new Float64Array(3);
    blendSkinVertex(table, Int32Array.of(0, SKIN_JOINT_STRIDE), Float64Array.of(0.5, 0.5), 0, 2, true, 1, 0, 0, true, out, 0, stretch);
    // The mean of (1, 0, 0) and (3, 0, 2), then half of the 4 m shift.
    assert.deepEqual([...out], [4, 0, 1]);
  });
});
