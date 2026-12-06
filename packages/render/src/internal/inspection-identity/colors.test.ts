import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { colors } from "./colors";

describe("colors", (): void => {
  test("reads each comma-separated pattern=rrggbb pair, trimming the pattern", (): void => {
    assert.deepEqual(colors(" arm = ff0000,leg=00FF7f"), [
      { pattern: "arm", color: 0xff0000 },
      { pattern: "leg", color: 0x00ff7f },
    ]);
  });

  test("reads nothing from an absent or empty list", (): void => {
    assert.deepEqual(colors(undefined), []);
    assert.deepEqual(colors(null), []);
    assert.deepEqual(colors(""), []);
  });

  test("refuses an item that is not pattern=rrggbb", (): void => {
    assert.throws(() => colors("arm"), /not pattern=rrggbb/);
    assert.throws(() => colors("arm=fff"), /arm=fff/);
    assert.throws(() => colors("arm=gg0000"), /arm=gg0000/);
  });
});
