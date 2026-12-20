import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanWorkout as Workout } from "./AutoMovieMotionHumanWorkout";

test("each rope turn shares the stopped dip with the preceding landing and reserves one final absorption", () => {
  // Synthetic joint marks exercise declaration identity only.
  const crouch: Workout.IRope["crouch"] = {
    pitch: 0, yaw: 0, roll: 0, lift: 0,
    joints: {
      leftUpperLeg: [30, 0, 0], rightUpperLeg: [30, 0, 0],
      leftLowerLeg: [60, 0, 0], rightLowerLeg: [60, 0, 0],
      leftFoot: [30, 0, 0], rightFoot: [30, 0, 0],
    },
  };
  for (const count of [1, 3]) {
    const { binding } = Workout.jumpRope({
      count, period: 0.6, flight: 0.25, enter: 1, crouch,
      prop: "rope", rotation: "ropeTurn", leftGrip: "leftGrip", rightGrip: "rightGrip",
    });
    assert.deepEqual(binding?.cycle, { first: "turn", last: "landed", count, boundary: "next" });
    const hops = binding?.operands?.hops;
    assert.ok(hops?.type === "support");
    assert.deepEqual(hops.props.keys, [
      { time: "turn", posture: crouch, stop: true },
      { time: "takeoff", posture: "entered", stop: false },
      { time: "landed", posture: "entered", stop: false },
      { time: "end", posture: crouch, stop: true },
    ]);
    assert.deepEqual(hops.props.flights, [{ start: "takeoff", end: "landed" }]);
    const passage = binding?.operands?.passage;
    assert.ok(passage?.type === "keepClear");
    assert.equal(passage.props.start, "takeoff1");
    assert.equal(passage.props.end, `landed${count}`);
  }
});
