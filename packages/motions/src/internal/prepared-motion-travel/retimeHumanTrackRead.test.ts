import type { IAutoMovieMotionHumanPosture, IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { retimeHumanTrackRead } from "./retimeHumanTrackRead";

const POSTURE: IAutoMovieMotionHumanPosture = { root: { x: 0, y: 1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };

test("reads the track at its own second, behind the offset and slowed by the scale", () => {
  const seen: number[] = [];
  const read: IAutoMovieMotionHumanPreparedPosture["read"] = (t: number): IAutoMovieMotionHumanPosture => {
    seen.push(t);
    return POSTURE;
  };
  const retimed: IAutoMovieMotionHumanPreparedPosture["read"] = retimeHumanTrackRead(read, { offset: 1, scale: 2, sourceEnd: 2, targetEnd: 5 });
  assert.equal(retimed(1), POSTURE);
  retimed(5);
  assert.deepEqual(seen, [0, 2]);
});
