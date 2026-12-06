import type { IAutoMovieMotionHumanWalkFoot, IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IWalkReachStance } from "../../locomotion/IWalkReachStance";
import { walkReachWeight } from "../../locomotion/walkReachWeight";
import type { ISide } from "./ISide";
import { sided } from "./sided";

const JOINT: IAutoMovieVector3 = { x: 0.1, y: 0.9, z: 0 };

function stance(): IWalkReachStance {
  throw new Error("not read");
}

function foot(swing?: IAutoMovieMotionHumanWalkFoot.IScheduledSwing): IAutoMovieMotionHumanWalkFoot.IScheduled {
  return {
    placement: { ankle: { x: 0.1, y: 0.08, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    toes: 0,
    ...(swing === undefined ? {} : { swing }),
  };
}

test("bears a planted leg's whole weight", () => {
  const side: ISide = sided(JOINT, foot(), undefined, stance, 3);
  assert.equal(side.joint, JOINT);
  assert.equal(side.weight, 1);
  assert.equal(side.bearing, true);
  assert.equal(side.named, undefined);
  assert.equal(side.stance, stance);
  assert.equal(side.pitch, 3);
});

test("weighs a swinging leg by its swing", () => {
  const swinging: IAutoMovieMotionHumanWalkFoot.IScheduled = foot({ u: 0.5, off: 0, on: 1 });
  const side: ISide = sided(JOINT, swinging, undefined, stance, undefined);
  assert.equal(side.weight, walkReachWeight(swinging));
  assert.equal(side.bearing, side.weight > 0);
});

test("bears nothing on a leg whose shortening is named", () => {
  assert.equal(sided(JOINT, foot(), -0.02, stance, undefined).bearing, false);
});
