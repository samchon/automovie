import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IHumanKnotTimingLimit } from "./IHumanKnotTimingLimit";
import { parametrizeHumanKnotsTighter } from "./parametrizeHumanKnotsTighter";

test("keeps the lower velocity and the lower acceleration, from either limit", () => {
  const a: IHumanKnotTimingLimit = { velocity: 2, acceleration: 9 };
  const b: IHumanKnotTimingLimit = { velocity: 3, acceleration: 6 };
  assert.deepEqual(parametrizeHumanKnotsTighter(a, b), { velocity: 2, acceleration: 6 });
  assert.deepEqual(parametrizeHumanKnotsTighter(b, a), { velocity: 2, acceleration: 6 });
  assert.deepEqual(parametrizeHumanKnotsTighter(a, a), a);
});
