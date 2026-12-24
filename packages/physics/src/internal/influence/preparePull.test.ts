import type { IAutoMovieRigSolid, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { preparePull } from "./preparePull";

describe("The pull of a centre on a link", (): void => {
  const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
  const at = (position: IAutoMovieVector3 = zero) => ({ id: "part", material: "stone", transform: { position, rotation: still } });
  const box = (x: number, y: number, z: number, position: IAutoMovieVector3 = zero): IAutoMovieRigSolid => ({ ...at(position), kind: "box", halfExtents: { x, y, z } });
  const near = (actual: readonly number[], expected: readonly number[], error: number): void =>
    actual.forEach((value, axis) => assert.ok(Math.abs(value - expected[axis]) <= error, `${actual.join(" ")} is not ${expected.join(" ")}`));

  /** The mean of `d / |d|³` over a box by a sum over small cells, none of which has its middle at the place. */
  function sum(half: readonly [number, number, number], place: readonly [number, number, number], cells: number): readonly number[] {
    const out: number[] = [0, 0, 0];
    const middle = (index: number, axis: number): number => half[axis] * ((2 * index + 1) / cells - 1);
    for (let i: number = 0; i < cells; ++i)
      for (let j: number = 0; j < cells; ++j)
        for (let k: number = 0; k < cells; ++k) {
          const way = [middle(i, 0) - place[0], middle(j, 1) - place[1], middle(k, 2) - place[2]];
          const far = Math.hypot(way[0], way[1], way[2]);
          way.forEach((one, axis) => (out[axis] += one / (far * far * far)));
        }
    return out.map((one) => one / (cells * cells * cells));
  }

  test("a box is pulled as the sum over its parts, outside of it, inside and on a face", (): void => {
    const half = [0.3, 0.1, 0.2] as const;
    const { read, solid } = preparePull([box(...half)], zero);
    assert.ok(solid);
    for (const place of [[0.5, 0.3, -0.4], [0.9, 0, 0], [0.12, 0.05, -0.08], [0.3, 0.02, 0.05]] as const) {
      const [x, y, z] = place;
      const { mean, whole } = read(x, y, z);
      assert.equal(whole, false);
      const expected = sum(half, place, 60);
      // A cell beside the place misses by about the pull of its own size.
      near(mean, expected, 0.02 * Math.hypot(expected[0], expected[1], expected[2]));
    }
    near(read(0, 0, 0).mean, [0, 0, 0], 1e-12);
  });

  test("a ball is pulled as a point outside, and evenly less inside", (): void => {
    const { read } = preparePull([{ ...at(), kind: "sphere", radius: 0.5 }], zero);
    near(read(-2, 0, 0).mean, [1 / 4, 0, 0], 1e-12);
    near(read(-0.2, 0, 0).mean, [0.2 / 0.125, 0, 0], 1e-12);
    near(read(0, 0, 0).mean, [0, 0, 0], 0);
  });

  test("a mesh around a ball comes near to the ball", (): void => {
    // A capsule without a straight part is one ball, written with flat faces.
    const { read } = preparePull([{ ...at(), kind: "capsule", radius: 0.5, halfLength: 0 }], zero);
    near(read(-0.2, 0, 0).mean, [0.2 / 0.125, 0, 0], 0.02);
    near(read(0, 1.5, 0).mean, [0, -1 / 2.25, 0], 0.01);
  });

  test("from afar and without a volume it is a point at the centre of mass", (): void => {
    const centre = { x: 0, y: 1, z: 0 };
    const far = preparePull([box(0.1, 0.1, 0.1)], centre).read(0, -99, 0);
    assert.ok(far.whole);
    near(far.mean, [0, 1 / 10_000, 0], 1e-16);
    const bare = preparePull([], centre);
    assert.deepEqual([bare.solid, bare.read(0, 3, 0)], [false, { mean: [0, -1 / 4, 0], whole: true }]);
    // The volume stands around the stated centre, so a place there is not pulled to a side.
    near(preparePull([box(0.1, 0.1, 0.1)], centre).read(0, 1, 0).mean, [0, 0, 0], 1e-9);
  });

  test("two solids are pulled by their shares of the volume", (): void => {
    const { read } = preparePull([box(0.1, 0.1, 0.1, { x: -1, y: 0, z: 0 }), box(0.1, 0.1, 0.1, { x: 1, y: 0, z: 0 })], zero);
    const alone = preparePull([box(0.1, 0.1, 0.1)], zero);
    const [a, b] = [alone.read(1.05, 0.3, 0).mean, alone.read(-0.95, 0.3, 0).mean];
    near(read(0.05, 0.3, 0).mean, [0, 1, 2].map((axis) => (a[axis] + b[axis]) / 2), 1e-12);
  });
});
