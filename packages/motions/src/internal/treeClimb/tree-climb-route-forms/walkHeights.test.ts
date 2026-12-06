import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { walkHeights } from "./walkHeights";

import { motionHumanBody } from "../../../../../../tooling/test-runner/src/support/human/motionHumanBody";
import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

test("steps knee-high, at the ankle plus the shank, then hip-high", () => {
  const { measure }: IAutoMovieMotionHumanBody = motionHumanBody("m-average");
  const [knee, hip] = walkHeights(measure);
  assert.equal(knee, measure.ankleHeight + measure.shank);
  assert.equal(hip, measure.hipHeight);
  assert.ok(knee < hip);
});

test("scales the steps with the body", () => {
  const small = walkHeights(motionHumanBody("f-small").measure);
  const tall = walkHeights(motionHumanBody("m-tall").measure);
  assert.ok(small[0] < tall[0] && small[1] < tall[1]);
});
