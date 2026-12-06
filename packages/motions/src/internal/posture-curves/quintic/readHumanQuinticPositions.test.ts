import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { readHumanQuinticPositions } from "./readHumanQuinticPositions";

test("evaluates all dimensions at a normalized interval share", () => {
  // t^5 and (1 + t)^2 over 2 s, at a quarter of the interval (t = 0.5 s).
  assert.deepEqual(
    readHumanQuinticPositions([[0, 0, 0, 0, 0, 32], [1, 4, 4, 0, 0, 0]], 0.25),
    [1 / 32, 9 / 4],
  );
});
