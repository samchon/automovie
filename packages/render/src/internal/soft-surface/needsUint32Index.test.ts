import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { needsUint32Index } from "./needsUint32Index";

describe("needsUint32Index", (): void => {
  test("needs no wide index without indices", (): void => {
    assert.equal(needsUint32Index(null), false);
    assert.equal(needsUint32Index([]), false);
  });

  test("keeps a 16-bit index while every value stays below 65535", (): void => {
    assert.equal(needsUint32Index([0, 1, 65534]), false);
  });

  test("widens at the first value that reaches 65535, wherever it sits", (): void => {
    assert.equal(needsUint32Index([65535]), true);
    assert.equal(needsUint32Index([65535, 0, 1]), true);
    assert.equal(needsUint32Index([0, 1, 70000]), true);
  });
});
