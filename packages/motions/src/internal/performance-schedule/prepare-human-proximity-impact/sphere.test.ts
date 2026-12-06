import { ORIGIN } from "../../reference-frames/ORIGIN";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { sphere } from "./sphere";

describe("sphere", () => {
  test("builds a proximity sphere of the radius at the origin", () => {
    assert.deepEqual(sphere("effector", 0.04), {
      id: "effector",
      kind: "sphere",
      material: "proximity",
      transform: ORIGIN,
      radius: 0.04,
    });
  });
});
