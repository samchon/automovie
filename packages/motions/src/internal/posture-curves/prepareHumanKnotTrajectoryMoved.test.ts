import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnot } from "./IHumanKnot";
import type { IPrepareHumanKnotTrajectorySpan } from "./IPrepareHumanKnotTrajectorySpan";
import type { IPrepareHumanKnotTrajectoryTimeline } from "./IPrepareHumanKnotTrajectoryTimeline";
import type { IHumanQuinticSegmentState } from "./quintic/IHumanQuinticSegmentState";
import { prepareHumanKnotTrajectoryMoved } from "./prepareHumanKnotTrajectoryMoved";

function near(actual: readonly number[], expected: readonly number[]): void {
  for (const [axis, value] of expected.entries())
    assert.ok(Math.abs(actual[axis]! - value) <= 1e-9, `${actual} against ${expected}`);
}

const KNOTS: readonly IHumanKnot[] = [
  { position: [0], dwell: 0.25 },
  { position: [1], dwell: 0 },
  { position: [3], dwell: 0 },
  { position: [2], dwell: 0 },
];

test("moves a fixed piece from the line's end through its knots' own seconds", () => {
  const earlier: IPrepareHumanKnotTrajectorySpan = {
    start: 0,
    position: (): number[] => [0],
    state: (): IHumanQuinticSegmentState => ({ position: [0], velocity: [0], acceleration: [0], jerk: [0] }),
  };
  const line: IPrepareHumanKnotTrajectoryTimeline = { spans: [earlier], end: 0.25 };
  const moved: IPrepareHumanKnotTrajectoryTimeline = prepareHumanKnotTrajectoryMoved(
    line,
    KNOTS,
    { kind: "fixed", times: [0, 1, 2, 3] },
    { first: 0, last: 2 },
  );
  assert.equal(moved.end, 2);
  assert.equal(moved.spans.length, 2);
  assert.equal(moved.spans[0], earlier);
  const span: IPrepareHumanKnotTrajectorySpan = moved.spans[1]!;
  assert.equal(span.start, 0.25);
  near(span.position(0.25), [0]);
  near(span.position(1), [1]);
  near(span.position(2), [3]);
  // The line it extended is left as it was.
  assert.deepEqual(line.spans, [earlier]);
});
