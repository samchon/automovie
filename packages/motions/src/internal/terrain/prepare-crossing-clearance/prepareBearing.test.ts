import type { AutoMovieHumanoidBone, IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import { prepareBearing } from "./prepareBearing";

function window(
  part: IAutoMovieMotionHumanContactWindow["part"],
  start: number,
  end: number,
  subject?: string,
): IAutoMovieMotionHumanContactWindow {
  return {
    part,
    kind: "plant",
    start,
    end,
    support: subject === undefined ? { kind: "ground" } : { kind: "prop", subject },
  };
}

const WINDOWS: readonly IAutoMovieMotionHumanContactWindow[] = [
  window("leftHand", 0.2, 0.5, "wall"),
  window("rightFoot", 0.6, 1, "wall"),
  window("leftFoot", 0, 1),
  window("rightHand", 0, 1, "rail"),
];

test("bears a hand or foot bone on the subject within its window", () => {
  const bears: (bone: AutoMovieHumanoidBone, ratio: number) => boolean = prepareBearing(WINDOWS, "wall");
  assert.equal(bears("leftHand", 0.2), true);
  assert.equal(bears("leftIndexDistal", 0.4), true);
  assert.equal(bears("leftHand", 0.5), false);
  assert.equal(bears("leftHand", 0.1), false);
  // A window running to the end holds at the end itself.
  assert.equal(bears("rightToes", 1), true);
});

test("bears nothing on another subject, the ground or a bone that is no hand or foot", () => {
  const bears: (bone: AutoMovieHumanoidBone, ratio: number) => boolean = prepareBearing(WINDOWS, "wall");
  assert.equal(bears("rightHand", 0.5), false);
  assert.equal(bears("leftFoot", 0.5), false);
  assert.equal(bears("hips", 0.3), false);
  assert.equal(prepareBearing(WINDOWS, "rail")("rightHand", 0.5), true);
});
