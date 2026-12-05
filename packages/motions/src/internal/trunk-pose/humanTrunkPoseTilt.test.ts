import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { humanTrunkPoseTilt } from "./humanTrunkPoseTilt";

describe("humanTrunkPoseTilt", () => {
  const entry: IAutoMovieMotionHumanPosture = {
    root: { x: 2, y: 1, z: -3 },
    yaw: 90,
    pitch: 4,
    roll: 5,
    joints: {},
    limbs: {},
  };

  test("adds signed pitch and roll around the unchanged root and heading", () => {
    const tilt: IAutoMovieMotionHumanPrimitive = humanTrunkPoseTilt({
      start: 0.25,
      end: 1,
      angles: (seconds: number) => ({ pitch: 12 * seconds, roll: -10 * seconds }),
    });
    const posed: IAutoMovieMotionHumanPosture = tilt.write(entry, 1);
    // 4 + 12 and 5 - 10; the root and yaw pass through untouched.
    assert.deepEqual(
      [posed.pitch, posed.roll, posed.yaw, posed.root],
      [16, -5, 90, { x: 2, y: 1, z: -3 }],
    );
    assert.deepEqual(entry.pitch, 4);
  });

  test("claims and reads only the trunk over its authored window", () => {
    const tilt: IAutoMovieMotionHumanPrimitive = humanTrunkPoseTilt({
      start: 0.25,
      end: 1,
      angles: () => ({ pitch: 0, roll: 0 }),
    });
    assert.deepEqual(
      [tilt.channels, tilt.reads, tilt.start, tilt.end],
      [["trunk"], ["trunk"], 0.25, 1],
    );
  });

  test("reads the authored angles at the written second", () => {
    const seconds: number[] = [];
    const tilt: IAutoMovieMotionHumanPrimitive = humanTrunkPoseTilt({
      start: 0,
      end: 2,
      angles: (t: number) => {
        seconds.push(t);
        return { pitch: t, roll: -t };
      },
    });
    assert.deepEqual(
      [1.5, 0.5].map((t: number) => tilt.write(entry, t).pitch),
      [5.5, 4.5],
    );
    assert.deepEqual(seconds, [1.5, 0.5]);
  });
});
