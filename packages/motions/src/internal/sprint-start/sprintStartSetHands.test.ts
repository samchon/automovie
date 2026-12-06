import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISprintSetBridge } from "./ISprintSetBridge";
import { sprintStartSetHands } from "./sprintStartSetHands";

function LOCAL(point: IAutoMovieVector3): IAutoMovieVector3 {
  return point;
}

function pointOf(target: IAutoMovieMotionHumanBodyFitTypes.ITarget | undefined): IAutoMovieVector3 {
  assert.ok(target?.point !== undefined, "a pad target names its point");
  return target.point;
}

function distance(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
}

test("bridges each hand on the line a shoulder's half width out, its pads one spread apart", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { shoulderHalfWidth, footLength } = body.measure;
  for (const [side, out] of [["left", 1], ["right", -1]] as const) {
    const bridge: ISprintSetBridge = sprintStartSetHands(body, LOCAL, side);
    const [index, thumb] = bridge.targets;
    // The goals keep the pads' own spacing across the line.
    assert.ok(Math.abs(distance(index!.goal, thumb!.goal) - distance(pointOf(index), pointOf(thumb))) <= 1e-12);
    for (const target of bridge.targets) {
      assert.equal(target.bone, side === "left" ? "leftHand" : "rightHand");
      assert.deepEqual(target.axes, ["x", "z"]);
      assert.equal(target.goal.y, 0);
      assert.equal(target.goal.z, footLength);
    }
    // The pads straddle the shoulder line: their midpoint lies a half width out.
    assert.ok(Math.abs((index!.goal.x + thumb!.goal.x) / 2 - out * shoulderHalfWidth) <= 1e-12);
    assert.ok(out * (index!.goal.x - thumb!.goal.x) > 0);
    // The wrist stands over that midpoint, as high as the pads' midpoint reaches.
    const middle: IAutoMovieVector3 = {
      x: (pointOf(index).x + pointOf(thumb).x) / 2,
      y: (pointOf(index).y + pointOf(thumb).y) / 2,
      z: (pointOf(index).z + pointOf(thumb).z) / 2,
    };
    assert.ok(Math.abs(bridge.wrist.x - out * shoulderHalfWidth) <= 1e-12);
    assert.ok(Math.abs(bridge.wrist.y - Math.hypot(middle.x, middle.y, middle.z)) <= 1e-12);
  }
});
