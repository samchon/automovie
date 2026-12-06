import type { IAutoMovieHumanLimbGoal, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareLeg } from "./prepareLeg";

const goal = { point: { x: 1, y: 0, z: 0 } } as IAutoMovieHumanLimbGoal;

describe("prepareLeg", () => {
  it("writes and reads back only its own side's leg", () => {
    for (const side of ["left", "right"] as const) {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
      const leg = prepareLeg(side);
      leg.write(limbs, goal);
      assert.equal(leg.read(limbs), goal);
      assert.deepEqual(Object.keys(limbs), [side === "left" ? "leftLeg" : "rightLeg"]);
      assert.equal(prepareLeg(side === "left" ? "right" : "left").read(limbs), undefined);
    }
  });
});
