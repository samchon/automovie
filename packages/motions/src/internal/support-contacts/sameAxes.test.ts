import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sameAxes } from "./sameAxes";

describe("sameAxes", (): void => {
  test("matches two open targets, and no open target with a constrained one", (): void => {
    assert.equal(sameAxes(undefined, undefined), true);
    assert.equal(sameAxes(undefined, ["y"]), false);
    assert.equal(sameAxes(["y"], undefined), false);
  });

  test("matches the same axes only in the same order", (): void => {
    assert.equal(sameAxes(["x", "z"], ["x", "z"]), true);
    assert.equal(sameAxes(["x", "z"], ["z", "x"]), false);
    assert.equal(sameAxes(["x", "z"], ["x"]), false);
    assert.equal(sameAxes([], []), true);
  });
});
