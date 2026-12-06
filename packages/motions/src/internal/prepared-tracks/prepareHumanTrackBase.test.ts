import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanTrackBase } from "./prepareHumanTrackBase";

test("keeps the window and adds no weight curve without weight keys", () => {
  assert.deepEqual(prepareHumanTrackBase({ start: 0.5, end: 2 }), { start: 0.5, end: 2 });
});

test("prepares a fading weight as the minimum-jerk quintic from 1 to 0", () => {
  const base = prepareHumanTrackBase({
    start: 0,
    end: 1,
    weight: [
      { type: "stop", time: 0, value: 1 },
      { type: "stop", time: 1, value: 0 },
    ],
  });
  // 1 − (10u³ − 15u⁴ + 6u⁵) (Flash and Hogan 1985).
  [1, 0, 0, -10, 15, -6].forEach((expected: number, i: number) =>
    assert.ok(Math.abs(base.weight!.coefficients[i]! - expected) <= 1e-9, `c${i}`),
  );
});
