import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { webVttTime } from "./webVttTime";

test("formats milliseconds with full precision and unbounded hours", () => {
  const cases: readonly [number, string][] = [
    [0, "00:00:00.000"],
    [3_723_004, "01:02:03.004"],
    [360_000_000, "100:00:00.000"],
  ];
  for (const [milliseconds, expected] of cases)
    assert.equal(webVttTime(milliseconds), expected);
});
