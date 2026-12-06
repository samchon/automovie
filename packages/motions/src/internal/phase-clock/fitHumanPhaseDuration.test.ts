import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { fitHumanPhaseDuration } from "./fitHumanPhaseDuration";

test("keeps the available tail when it is longer than the minimum", () => {
  assert.deepEqual(fitHumanPhaseDuration(8, 3, 2), {
    opening: 3,
    remaining: 5,
  });
});

test("clips the opening and preserves an explicitly required rest", () => {
  assert.deepEqual(fitHumanPhaseDuration(4, 6), {
    opening: 4,
    remaining: 0,
  });
  assert.deepEqual(fitHumanPhaseDuration(4, 6, 0.75), {
    opening: 4,
    remaining: 0.75,
  });
});
