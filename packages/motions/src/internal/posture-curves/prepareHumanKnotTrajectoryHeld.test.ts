import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPrepareHumanKnotTrajectorySpan } from "./IPrepareHumanKnotTrajectorySpan";
import type { IPrepareHumanKnotTrajectoryTimeline } from "./IPrepareHumanKnotTrajectoryTimeline";
import { prepareHumanKnotTrajectoryHeld } from "./prepareHumanKnotTrajectoryHeld";

const LINE: IPrepareHumanKnotTrajectoryTimeline = { spans: [], end: 1.5 };

test("holds a dwelling knot at rest from the line's end for its dwell", () => {
  const held: IPrepareHumanKnotTrajectoryTimeline = prepareHumanKnotTrajectoryHeld(
    LINE,
    { position: [0.2, -0.4], dwell: 0.75 },
    [0, 0],
  );
  assert.equal(held.end, 2.25);
  assert.equal(held.spans.length, 1);
  const rest: IPrepareHumanKnotTrajectorySpan = held.spans[0]!;
  assert.equal(rest.start, 1.5);
  // At rest anywhere in the dwell: the knot's position, no motion.
  for (const t of [1.5, 2, 2.25]) {
    assert.deepEqual(rest.position(t), [0.2, -0.4]);
    assert.deepEqual(rest.state(t), {
      position: [0.2, -0.4],
      velocity: [0, 0],
      acceleration: [0, 0],
      jerk: [0, 0],
    });
  }
});

test("hands out fresh arrays a reader may write", () => {
  const rest: IPrepareHumanKnotTrajectorySpan = prepareHumanKnotTrajectoryHeld(
    LINE,
    { position: [1, 2], dwell: 1 },
    [0, 0],
  ).spans[0]!;
  rest.position(1.5)[0] = 9;
  rest.state(1.5).velocity[0] = 9;
  assert.deepEqual(rest.position(2), [1, 2]);
  assert.deepEqual(rest.state(2).velocity, [0, 0]);
});

test("adds nothing for a knot that does not dwell", () => {
  assert.equal(
    prepareHumanKnotTrajectoryHeld(LINE, { position: [1, 2], dwell: 0 }, [0, 0]),
    LINE,
  );
});
