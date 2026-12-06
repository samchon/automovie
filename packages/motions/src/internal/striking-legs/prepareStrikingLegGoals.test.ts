import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanFoot } from "@automovie/interface";

import { prepareStrikingLegGoals } from "./prepareStrikingLegGoals";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const FEET: Record<"left" | "right", IAutoMovieMotionHumanFoot.IPlacement> = {
  left: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  right: { ankle: { x: -0.1, y: 0.08, z: 0.3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};

test("aims each leg at its ankle, planting a bearing foot at its ball and freeing the other", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { leftLeg, rightLeg } = prepareStrikingLegGoals(body, FEET, { left: true, right: false })();
  assert.deepEqual([leftLeg.point, rightLeg.point], [FEET.left.ankle, FEET.right.ankle]);
  assert.equal(leftLeg.planted, true);
  assert.ok(leftLeg.contact !== undefined);
  assert.ok(rightLeg.planted === undefined && rightLeg.contact === undefined);
});

test("hands every read records of its own, so a consumer's edit never reaches the next read", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const goals = prepareStrikingLegGoals(body, FEET);
  const first = goals();
  first.leftLeg.point.x = 9;
  first.leftLeg.bend!.y = 9;
  first.leftLeg.contact!.z = 9;
  const second = goals();
  assert.deepEqual(second.leftLeg.point, FEET.left.ankle);
  assert.notEqual(second.leftLeg.bend!.y, 9);
  assert.notEqual(second.leftLeg.contact!.z, 9);
  assert.deepEqual(FEET.left.ankle, { x: 0.1, y: 0.08, z: 0 });
});
