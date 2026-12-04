import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import { assert } from "../../../../../test/src/support/unit";

import { humanTrunkPoseTilt } from "./humanTrunkPoseTilt";

export function test_motions_compose_lean_tilt(): void {
  const entry: IAutoMovieMotionHumanPosture = {
    root: { x: 2, y: 1, z: -3 },
    yaw: 90,
    pitch: 4,
    roll: 5,
    joints: {},
    limbs: {},
  };
  const tilt: IAutoMovieMotionHumanPrimitive = humanTrunkPoseTilt({
    start: 0,
    end: 1,
    angles: (seconds: number) => ({ pitch: 12 * seconds, roll: -10 * seconds }),
  });
  const posed: IAutoMovieMotionHumanPosture = tilt.write(entry, 1);
  assert.deepEqual(
    [posed.pitch, posed.roll, posed.yaw, posed.root],
    [16, -5, 90, { x: 2, y: 1, z: -3 }],
    "two signed increments around the same root",
  );
  assert.deepEqual(tilt.channels, ["trunk"], "limb claims");
}
