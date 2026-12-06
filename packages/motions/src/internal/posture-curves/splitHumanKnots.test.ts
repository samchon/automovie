import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnot } from "./IHumanKnot";
import { splitHumanKnots } from "./splitHumanKnots";

test("splits movement at interior dwells and shares their boundary knot", () => {
  const knots: IHumanKnot[] = [
    { position: [0], dwell: 0.5 },
    { position: [1], dwell: 0 },
    { position: [2], dwell: 0.25 },
    { position: [3], dwell: 0.5 },
    { position: [4], dwell: 0.75 },
  ];
  assert.deepEqual(splitHumanKnots(knots), [
    { first: 0, last: 2 },
    { first: 2, last: 3 },
    { first: 3, last: 4 },
  ]);
  assert.deepEqual(splitHumanKnots(knots.slice(0, 1)), []);
});
