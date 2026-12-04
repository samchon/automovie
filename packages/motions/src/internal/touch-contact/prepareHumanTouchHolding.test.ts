import { assert, test } from "../../../../../test/src/support/unit";

import { motionClock } from "../phase-clock/motionClock";
import { prepareHumanTouchHolding } from "./prepareHumanTouchHolding";

test("reads held contact from arrival through the instant before release", (): void => {
  const holding = prepareHumanTouchHolding(
    motionClock(1, [
      { name: "relax", time: 0.75 },
      { name: "ready", time: 0.25 },
    ]),
  );
  const queries: readonly (readonly [number, boolean])[] = [
    [0.75, false],
    [0.25, true],
    [0.25 - 1 / 64, false],
    [0.75 - 1 / 64, true],
    [0.5, true],
    [0.25, true],
  ];
  for (const [time, expected] of queries) assert.equal(holding(time), expected);
});

test("a touch that releases at arrival has no held instant", (): void => {
  const holding = prepareHumanTouchHolding(
    motionClock(1, [
      { name: "ready", time: 0.5 },
      { name: "relax", time: 0.5 },
    ]),
  );
  assert.deepEqual([0.5, 0.75, 0.25, 0.5].map(holding), [
    false,
    false,
    false,
    false,
  ]);
});
