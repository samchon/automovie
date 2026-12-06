import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { humanTracePathTime } from "./humanTracePathTime";

/** A pen-down stroke, a lift of 6 mm over its middle, and a pen-down stroke. */
const LIFTED: readonly IAutoMovieVector3[] = [
  { x: 0.08, y: 0, z: 0 },
  { x: 0.04, y: 0, z: 0 },
  { x: 0, y: 0.006, z: 0 },
  { x: -0.04, y: 0, z: 0 },
  { x: -0.08, y: 0, z: 0 },
];

/** The hand's rate limits the path is timed under. */
const LIMIT = { velocity: 1.5, acceleration: 16.1 } as const;

/** The knots of a path whose coordinates count their reads. */
function counted(points: readonly IAutoMovieVector3[]): {
  points: IAutoMovieVector3[];
  reads: () => number;
} {
  let reads: number = 0;
  return {
    points: points.map(({ x, y, z }): IAutoMovieVector3 => ({
      get x(): number {
        ++reads;
        return x;
      },
      get y(): number {
        ++reads;
        return y;
      },
      get z(): number {
        ++reads;
        return z;
      },
    })),
    reads: (): number => reads,
  };
}

describe("humanTracePathTime", () => {
  test("rests a lifted path on two surface stretches, flat inside and lifted between", () => {
    const timed = humanTracePathTime(LIFTED, LIMIT, 1e-6);
    assert.equal(timed.surfaces.length, 2);
    const [first, last] = timed.surfaces;
    assert.equal(first!.start, 0);
    assert.equal(last!.end, timed.end);
    assert.ok(first!.end < last!.start);
    let lifted: number = 0;
    for (let k: number = 0; k <= 400; ++k) {
      const seconds: number = (timed.end * k) / 400;
      const { y } = timed.at(seconds);
      if (timed.surfaces.some(({ start, end }) => start <= seconds && seconds <= end))
        assert.equal(y, 0, `on the surface at ${seconds} s`);
      else lifted = Math.max(lifted, y);
    }
    assert.ok(lifted > 0);
  });

  test("times a path with no lift as one surface stretch", () => {
    const level = humanTracePathTime(
      LIFTED.map((point) => ({ ...point, y: 0 })),
      LIMIT,
      1e-6,
    );
    assert.deepEqual(level.surfaces.map(({ start, end }) => [start, end]), [[0, level.end]]);
  });

  test("reads no knot once timed, however often or in whatever order it is read", () => {
    const { points, reads } = counted(LIFTED);
    const timed = humanTracePathTime(points, LIMIT, 1e-6);
    const prepared: number = reads();
    const forward = [0, 0.25, 0.5, 0.75, 1].map((share) => timed.at(timed.end * share));
    const backward = [1, 0.75, 0.5, 0.25, 0].map((share) => timed.at(timed.end * share));
    assert.equal(reads(), prepared);
    assert.deepEqual(forward, backward.reverse());
  });
});
