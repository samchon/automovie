import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isShade } from "./isShade";

describe("isShade", (): void => {
  test("accepts every named shade", (): void => {
    for (const name of ["beauty", "depth", "mask", "normal", "outline", "pose", "albedo", "graphics", "clay", "faces"])
      assert.equal(isShade(name), true);
  });

  test("refuses an unknown name and a differently cased one", (): void => {
    assert.equal(isShade("wireframe"), false);
    assert.equal(isShade("Depth"), false);
  });
});
