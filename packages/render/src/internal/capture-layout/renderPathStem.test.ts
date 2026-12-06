import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { renderPathStem } from "./renderPathStem";

test("makes a single filename stem and avoids reserved Windows names", () => {
  const cases: readonly [string, string][] = [
    ["shot 01/take", "shot_01_take"],
    ["final...", "final"],
    ["", "render"],
    [".", "render"],
    ["..", "render"],
    ["a/../b", "a_.._b"],
    ["con", "_con"],
    ["NUL.mp4", "_NUL.mp4"],
    ["console", "console"],
  ];
  for (const [input, expected] of cases)
    assert.equal(renderPathStem(input), expected, JSON.stringify(input));
});
