import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { picks } from "./picks";

describe("picks", (): void => {
  test("reads each comma-separated u:v pair of picture fractions", (): void => {
    assert.deepEqual(picks("0.25:0.5, 1:0"), [
      { u: 0.25, v: 0.5 },
      { u: 1, v: 0 },
    ]);
  });

  test("reads nothing from an absent or empty list", (): void => {
    assert.deepEqual(picks(undefined), []);
    assert.deepEqual(picks(""), []);
  });

  test("refuses a pair that is malformed or outside the picture", (): void => {
    assert.throws(() => picks("0.5"), /is not u:v/);
    assert.throws(() => picks("0.5:0.5:0.5"), /is not u:v/);
    assert.throws(() => picks("1.5:0.5"), /1\.5:0\.5/);
    assert.throws(() => picks("0.5:-0.1"), /0\.5:-0\.1/);
    assert.throws(() => picks("a:b"), /a:b/);
  });
});
