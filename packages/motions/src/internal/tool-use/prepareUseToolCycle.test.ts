
import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPreparedToolCycle } from "./IPreparedToolCycle";
import type { IToolGripPose } from "./IToolGripPose";
import { prepareToolKnots } from "./prepareToolKnots";
import { prepareUseToolCycle } from "./prepareUseToolCycle";

const BASE: Omit<IPreparedToolCycle, "kind"> = {
  turn: undefined,
  pose: {
    axis: { x: 0, y: 0, z: 1 },
    grip: { x: 1, y: 2, z: 3 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  },
  m: { forearm: 0.5 },
  work: { on: { x: 1, y: 2, z: 3 }, radius: 0.25 },
  forward: { x: 0, y: 0, z: 1 },
  left: { x: 1, y: 0, z: 0 },
};

test("saw amplitude changes excursion while keeping the contact grip and rotation", () => {
  const phase: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
    ...BASE,
    kind: "saw",
  });
  assert.deepEqual(phase(0, 2).grip, { x: 1, y: 2, z: 3 });
  assert.deepEqual(phase(0.25, 2).grip, { x: 1, y: 2, z: 3.25 });
  assert.deepEqual(phase(0.75, 2).grip, { x: 1, y: 2, z: 2.75 });
  assert.deepEqual(phase(0.25).rotation, BASE.pose.rotation);
});

test("stir quarter phases use the vessel radius at any free-stroke amplitude", () => {
  const phase: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
    ...BASE,
    kind: "stir",
  });
  const phases: readonly [number, IAutoMovieVector3][] = [
    [0, { x: 1, y: 2, z: 3 }],
    [0.25, { x: 1.25, y: 2, z: 3.25 }],
    [0.5, { x: 1, y: 2, z: 3.5 }],
    [0.75, { x: 0.75, y: 2, z: 3.25 }],
  ];
  for (const [ratio, expected] of phases) {
    for (const amplitude of [0.5, 2]) {
      const actual: IAutoMovieVector3 = phase(ratio, amplitude).grip;
      for (const axis of ["x", "y", "z"] as const)
        assert.ok(Math.abs(actual[axis] - expected[axis]) <= 4 * Number.EPSILON);
    }
  }
});

test("hammer winds back at mid-stroke and a screwdriver turns both ways", () => {
  const angles: number[] = [];
  const turn = (degrees: number): IToolGripPose => {
    angles.push(degrees);
    return BASE.pose;
  };
  const hammer: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
    ...BASE,
    turn,
    kind: "hammer",
  });
  const driver: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
    ...BASE,
    turn,
    kind: "screwdriver",
  });
  hammer(0.5);
  hammer(0.5, 0.5);
  driver(0.25, 0.5);
  driver(0.75, 2);
  assert.deepEqual(angles, [-70, -35, 15, -60]);
});

test("the hammer retraces its grip arc with three independent bend solves", () => {
  const hammer: ReturnType<typeof prepareUseToolCycle> = prepareUseToolCycle({
    ...BASE,
    kind: "hammer",
    turn: (degrees: number): IToolGripPose => ({
      grip: { x: degrees, y: 0, z: 0 }, rotation: BASE.pose.rotation,
    }),
  });
  let calls: number = 0;
  const { knots, bends } = prepareToolKnots(hammer, ({ grip }) => {
    ++calls;
    return grip;
  }, true);
  assert.equal(calls, 3);
  assert.deepEqual(knots[3], hammer(0.75));
  assert.equal(bends[3], bends[1]);
});
