import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IStepLocomotionStage } from "./IStepLocomotionStage";
import { placeEvents } from "./placeEvents";

const STILL: IAutoMovieMotionHumanPosture = {
  root: { x: 0, y: 0.9, z: 0 },
  yaw: 0,
  pitch: 0,
  roll: 0,
  joints: {},
  limbs: {},
};

function stage(
  start: number,
  end: number,
  events: readonly { name: string; time: number }[],
): IStepLocomotionStage {
  return {
    start,
    end,
    plan: {
      end: end - start,
      events: [...events],
      contacts: [],
      posture: () => STILL,
    },
  };
}

describe("place-step-locomotion/placeEvents", () => {
  test("renumbers footfalls continuously across stages, shifts times by start, and keeps non-footfalls only on last", () => {
    const first = stage(1, 3, [
      { name: "leftToeOff1", time: 0.2 },
      { name: "leftHeelStrike1", time: 0.8 },
      { name: "arrive", time: 2.0 },
    ]);
    const last = stage(3, 5, [
      { name: "leftToeOff1", time: 0.3 },
      { name: "rightHeelStrike1", time: 0.9 },
      { name: "arrive", time: 2.0 },
    ]);
    assert.deepEqual(placeEvents([first, last], last), [
      { name: "leftToeOff1", time: 1.2 },
      { name: "leftHeelStrike1", time: 1.8 },
      { name: "leftToeOff2", time: 3.3 },
      { name: "rightHeelStrike1", time: 3.9 },
      { name: "arrive", time: 5.0 },
    ]);
  });
});
