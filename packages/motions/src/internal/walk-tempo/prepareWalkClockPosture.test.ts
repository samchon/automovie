import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareWalkClockPosture } from "./prepareWalkClockPosture";
import type { WalkTempoRead } from "./WalkTempoRead";

/** A posture that records the plan second it was read at and the film second it was told. */
function posture(at: number, film: number | undefined): IAutoMovieMotionHumanPosture {
  return { root: { x: at, y: film ?? -1, z: 0 }, yaw: 0, pitch: 0, roll: 0, joints: {}, limbs: {} };
}

const READ: WalkTempoRead = (t, _projection, _evaluation, film) => posture(t, film);

/** Plan seconds run at half the film's rate. */
const half = (t: number): number => t / 2;

/** Film seconds lag the output's by one. */
const lag = (t: number): number => t - 1;

describe("prepareWalkClockPosture", () => {
  test("reads the plan at the source second of each output second", () => {
    const read = prepareWalkClockPosture({ posture: READ }, half).posture;
    assert.deepEqual(read(3).root, { x: 1.5, y: -1, z: 0 });
  });

  test("passes the film second through when the clock maps output to film first", () => {
    const read = prepareWalkClockPosture({ posture: READ }, half, lag).posture;
    // Output 3 s is film 2 s, which is plan 1 s.
    assert.deepEqual(read(3).root, { x: 1, y: 2, z: 0 });
  });

  test("puts a selectively prepared reader on the same clock", () => {
    const prepared = prepareWalkClockPosture(
      { posture: READ, preparePosture: () => READ },
      half,
      lag,
    ).preparePosture!([] as never);
    assert.deepEqual(prepared(3).root, { x: 1, y: 2, z: 0 });
  });

  test("prepares no selective reader for a plan without one", () => {
    assert.equal(prepareWalkClockPosture({ posture: READ }, half).preparePosture, undefined);
  });
});
