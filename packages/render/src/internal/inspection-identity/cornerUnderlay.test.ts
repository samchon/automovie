import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cornerUnderlay } from "./cornerUnderlay";

describe("cornerUnderlay", (): void => {
  test("reads the name, the two floor corners and the defaults for height and opacity", (): void => {
    const text: string = "plan:-1,-2,3,4";
    assert.deepEqual(cornerUnderlay(text, text.indexOf(":")), {
      kind: "corners",
      name: "plan",
      min: { x: -1, z: -2 },
      max: { x: 3, z: 4 },
      y: 0,
      opacity: 0.5,
    });
  });

  test("reads the optional floor height and opacity", (): void => {
    const text: string = "plan:0,0,1,1@y=0.25@opacity=0.75";
    const underlay = cornerUnderlay(text, text.indexOf(":"));
    assert.equal(underlay.y, 0.25);
    assert.equal(underlay.opacity, 0.75);
  });

  test("refuses an empty name, an empty or reversed footprint and an opacity outside (0, 1]", (): void => {
    for (const text of [":0,0,1,1", "plan:1,0,1,1", "plan:0,1,1,0", "plan:0,0,1,1@opacity=0", "plan:0,0,1,1@opacity=1.5", "plan:0,0,1", "plan:0,0,1,1@size=2"])
      assert.throws(() => cornerUnderlay(text, text.indexOf(":")), /Inspection underlay/);
  });
});
