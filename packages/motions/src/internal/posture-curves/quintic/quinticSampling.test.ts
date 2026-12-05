import { assert, test } from "../../../../../../test/src/support/unit";

import { prepareHumanMinimumJerkSplineQuintic } from "../prepareHumanMinimumJerkSplineQuintic";
import type { IHumanQuinticSegmentBoundary } from "./IHumanQuinticSegmentBoundary";
import type { IHumanQuinticSegmentSegment } from "./IHumanQuinticSegmentSegment";
import { humanQuinticSegmentPrepare } from "./humanQuinticSegmentPrepare";
import { prepareHumanQuinticSegmentPosition } from "./prepareHumanQuinticSegmentPosition";
import { prepareHumanQuinticSegmentState } from "./prepareHumanQuinticSegmentState";
import { readHumanQuinticPositions } from "./readHumanQuinticPositions";

// The boundary values come from t^5 and (1 + t)^2 at 0 s and 2 s.
const from: IHumanQuinticSegmentBoundary = {
  position: [0, 1],
  velocity: [0, 2],
  acceleration: [0, 2],
};
const to: IHumanQuinticSegmentBoundary = {
  position: [32, 9],
  velocity: [80, 6],
  acceleration: [160, 2],
};
const segment: IHumanQuinticSegmentSegment = {
  end: 2,
  coefficients: [[0, 0, 0, 0, 0, 32], [1, 4, 4, 0, 0, 0]],
};

test("scales endpoint derivatives into the normalized quintic", () => {
  assert.deepEqual(humanQuinticSegmentPrepare(from, to, 2), segment);
});

test("evaluates all dimensions at a normalized interval share", () => {
  assert.deepEqual(readHumanQuinticPositions(segment.coefficients, 0.25), [
    1 / 32,
    9 / 4,
  ]);
  const polynomial = prepareHumanMinimumJerkSplineQuintic(
    from.position,
    to.position,
    from.velocity,
    to.velocity,
    from.acceleration,
    to.acceleration,
    2,
  );
  assert.deepEqual(polynomial(0.75), [243 / 32, 25 / 4]);
});

test("clamps position to the segment and accepts seconds in any order", () => {
  const at = prepareHumanQuinticSegmentPosition(segment);
  assert.deepEqual([4, 0.5, -1, 0.5].map(at), [
    [32, 9],
    [1 / 32, 9 / 4],
    [0, 1],
    [1 / 32, 9 / 4],
  ]);
});

test("returns derivatives in seconds instead of normalized interval units", () => {
  assert.deepEqual(prepareHumanQuinticSegmentState(segment)(0.5), {
    position: [1 / 32, 9 / 4],
    velocity: [5 / 16, 3],
    acceleration: [5 / 2, 2],
    jerk: [15, 0],
  });
});
