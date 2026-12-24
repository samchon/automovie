import type { IAutoMovieResolvedRig, IAutoMovieRigFreedom, IAutoMovieRigJointBall } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILooseBound } from "./ILooseBound";
import type { ILoosePose } from "./ILoosePose";
import { listBounds } from "./listBounds";

const zero = { x: 0, y: 0, z: 0 }, still = { x: 0, y: 0, z: 0, w: 1 };
const freedom: IAutoMovieRigFreedom = { range: null, rest: 0 };
const ball: IAutoMovieRigJointBall = { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom };

/** A link on a ball whose three coordinates are loose, within 30 and 60 degrees of swing. */
function poseOf(motion: IAutoMovieRigJointBall, change: Partial<IAutoMovieResolvedRig> = {}): ILoosePose {
  return {
    rig: {
      rig: {
        type: "rig", id: "one", location: { file: "bounds.ts", line: 1, column: 1 }, links: [{ id: "root", solids: [], mass: null }, { id: "hangs", solids: [], mass: null }],
        joints: [{ id: "hook", parent: "root", child: "hangs", frame: { position: zero, rotation: still }, motion }],
      },
      digest: "one",
      links: [{ id: "root", parent: -1, last: 1, joint: -1, first: -1, count: 0 }, { id: "hangs", parent: 0, last: 1, joint: 0, first: 0, count: 3 }],
      coordinates: ([["x", "swing-x", 30], ["y", "swing-y", 60], ["twist", "twist", 20]] as const).map(([axis, kind, most]) => ({
        of: "hook", axis, link: 1, motion: kind, unit: "deg", least: -most, most, rest: 0, by: null,
      })),
      sites: [], shares: [], couplings: [], ends: [], carriers: [], symmetries: [], mass: null, ...change,
    },
    numbers: Int32Array.of(0, 1, 2), units: new Float64Array(3).fill(Math.PI / 180), still: new Float64Array(3), led: [], slack: [...(change.couplings ?? []).keys()],
  };
}

/** Compare every slope with the change of the way past the bound between two poses close by. */
function check(pose: ILoosePose, values: readonly number[], count: number, what: string): readonly ILooseBound[] {
  const bounds: readonly ILooseBound[] = listBounds(pose, Float64Array.from(values), new Float64Array(3));
  assert.equal(bounds.length, count, `${what}: bounds that are passed`);
  for (const [index, { past, slopes }] of bounds.entries()) {
    assert.ok(past > 0, `${what}: way past a bound`);
    for (const coordinate of values.keys()) {
      const [more, less]: readonly number[] = [1e-5, -1e-5].map((change) => {
        const moved: Float64Array = Float64Array.from(values);
        moved[coordinate] += change;
        return listBounds(pose, moved, new Float64Array(3))[index].past;
      });
      const slope: number = slopes.reduce((sum, one) => sum + (one.coordinate === coordinate ? one.slope : 0), 0);
      assert.ok(Math.abs((more - less) / 2e-5 - slope) < 5e-3, `${what}: slope of coordinate ${coordinate}: ${slope} instead of ${(more - less) / 2e-5}`);
    }
  }
  return bounds;
}

describe("The bounds of loose coordinates that a pose has passed", (): void => {
  test("a swing within the ellipse passes none, although it is close to both ranges", (): void => {
    assert.deepEqual(check(poseOf(ball), [20, 40, 0], 0, "within"), []);
    assert.deepEqual(check(poseOf(ball), [29.9, 0, 19.9], 0, "at the ranges"), []);
  });

  test("a swing beyond the ellipse is pushed back in both coordinates at once", (): void => {
    const share: number = 1.001;
    const [x, y]: readonly [number, number] = [share * 30 * Math.cos(1), -share * 60 * Math.sin(1)];
    const [bound] = check(poseOf(ball), [x, y, 0], 1, "beyond the ellipse");
    assert.ok(Math.abs(bound.past - (1 - 1 / share) * Math.hypot(x, y)) < 1e-9, "way past the ellipse");
  });

  test("beside a measured border the ranges of both coordinates hold too", (): void => {
    const round = (most: number): ILoosePose => poseOf({ ...ball, border: { pole: ball.axis, from: ball.side, rows: [{ at: 0, most }] } });
    const [bound] = check(round(25), [Math.sqrt(0.5) * 25.02, Math.sqrt(0.5) * 25.02, 0], 1, "beyond a round border");
    assert.ok(Math.abs(bound.past - 0.02) < 1e-6, "way past a round border");
    check(round(80), [30.02, 0, 0], 1, "beyond a range within the border");
  });

  test("a bound that depends on another coordinate moves with it", (): void => {
    const plain: ILoosePose = poseOf(ball);
    const depends: ILoosePose = {
      ...plain,
      rig: { ...plain.rig, coordinates: plain.rig.coordinates.map((one, k) => (k === 2 ? { ...one, by: { coordinate: 0, rows: Float64Array.of(-30, -5, 5, 30, -20, 20) } } : one)) },
    };
    const [bound] = check(depends, [10, 0, 15.5], 1, "a range by a row");
    assert.ok(Math.abs(bound.past - 0.5) < 1e-9, "way past the bound of 15 degrees");
  });

  test("a sum with a range is bound on both sides", (): void => {
    const pose: ILoosePose = poseOf(ball, { couplings: [{ type: "sum", coordinates: Int32Array.of(0, 2), factors: Float64Array.of(1, -2), least: -10, most: 5 }] });
    assert.deepEqual(check(pose, [4, 0, 2], 0, "within the sum"), []);
    assert.ok(Math.abs(check(pose, [10, 0, 2], 1, "above the sum")[0].past - 1) < 1e-9);
    assert.ok(Math.abs(check(pose, [-10, 0, 1], 1, "below the sum")[0].past - 2) < 1e-9);
  });
});
