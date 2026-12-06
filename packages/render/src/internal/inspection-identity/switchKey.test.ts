import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { switchKey } from "./switchKey";

describe("switchKey", (): void => {
  test("reads the name before the first equals sign", (): void => {
    assert.equal(switchKey("shade=flat"), "shade");
    assert.equal(switchKey("a=b=c"), "a");
  });

  test("reads a switch written without a value whole", (): void => {
    assert.equal(switchKey("grid"), "grid");
  });
});
