import type { IAutoMovieBone } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { pointLinkLongest } from "./pointLinkLongest";

const child = (bone: IAutoMovieBone["bone"], x: number, y: number): IAutoMovieBone => ({
  bone,
  parent: "leftHand",
  rest: { translation: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  constraint: null,
});

describe("pointLinkLongest", () => {
  test("picks the child whose rest offset is longest, the first of equals, and none of no children", () => {
    const a: IAutoMovieBone = child("leftThumbProximal", 0.03, 0.04);
    const b: IAutoMovieBone = child("leftMiddleProximal", 0, 0.09);
    const c: IAutoMovieBone = child("leftRingProximal", 0.09, 0);
    assert.equal(pointLinkLongest([a, b, c]), b);
    assert.equal(pointLinkLongest([c, b]), c);
    assert.equal(pointLinkLongest([]), undefined);
  });
});
