import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareCatchCarried } from "./prepareCatchCarried";

/** A posture standing at a root with a heading. */
function posture(root: IAutoMovieVector3, yaw: number): IAutoMovieMotionHumanPosture {
  return { root, yaw, pitch: 0, roll: 0, joints: {}, limbs: {} };
}

/** Whether two points agree to within rounding. */
function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 1e-12;
}

/** A carrier that walks +x one metre a second, turning 90 degrees a second, counting reads. */
function walker(): {
  carrier: NonNullable<IAutoMovieMotionHumanActionContext["carrier"]>;
  reads: () => number;
} {
  let reads: number = 0;
  return {
    carrier: {
      posture: (t: number): IAutoMovieMotionHumanPosture => {
        ++reads;
        return posture({ x: t, y: 0, z: 0 }, 90 * t);
      },
    } as NonNullable<IAutoMovieMotionHumanActionContext["carrier"]>,
    reads: (): number => reads,
  };
}

describe("prepareCatchCarried", () => {
  test("returns the point itself without a carrier", () => {
    const carried = prepareCatchCarried({} as never, undefined, 0.4);
    const point: IAutoMovieVector3 = { x: 1, y: 2, z: 3 };
    assert.equal(carried(point, 5), point);
  });

  test("moves a point stated against the stance with the carrier's root and heading", () => {
    const { carrier } = walker();
    const stance: IAutoMovieMotionHumanPosture = posture({ x: 0, y: 0, z: 0 }, 0);
    const carried = prepareCatchCarried({} as never, carrier, 0, stance);
    const point: IAutoMovieVector3 = { x: 0, y: 1.2, z: 0.5 };
    assert.ok(near(carried(point, 0), point), "unchanged at the stance");
    // One second later the root is 1 m along +x, turned 90 degrees: +z goes to +x.
    assert.ok(near(carried(point, 1), { x: 1.5, y: 1.2, z: 0 }), "carried a second later");
    // The heading is relative to the stance's own.
    const turned = prepareCatchCarried(
      {} as never,
      carrier,
      0,
      posture({ x: 0, y: 0, z: 0 }, 90),
    );
    assert.ok(near(turned(point, 1), { x: 1, y: 1.2, z: 0.5 }), "relative heading");
  });

  test("reads a given posture instead of the carrier's", () => {
    const { carrier, reads } = walker();
    const carried = prepareCatchCarried(
      {} as never,
      carrier,
      0,
      posture({ x: 0, y: 0, z: 0 }, 0),
    );
    const given = posture({ x: -2, y: 0, z: 1 }, 180);
    assert.ok(near(carried({ x: 1, y: 0, z: 0 }, 3, given), { x: -3, y: 0, z: 1 }));
    assert.equal(reads(), 0);
    carried({ x: 1, y: 0, z: 0 }, 3);
    assert.equal(reads(), 1);
  });
});
