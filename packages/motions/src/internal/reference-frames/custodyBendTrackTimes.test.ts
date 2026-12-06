import type { IAutoMovieMotionHumanPreparedTrack } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { custodyBendTrackTimes } from "./custodyBendTrackTimes";

const track = (value: object): IAutoMovieMotionHumanPreparedTrack => value as IAutoMovieMotionHumanPreparedTrack;

describe("custodyBendTrackTimes", () => {
  test("lists a keyed root, limb or prop track's position keys, then its rotation keys", () => {
    for (const type of ["root", "limb", "prop"])
      assert.deepEqual(
        custodyBendTrackTimes(track({ type, position: { times: [0, 0.5] }, rotation: { times: [0.25] } })),
        [0, 0.5, 0.25],
      );
  });

  test("lists a joint track's angle keys", () => {
    assert.deepEqual(custodyBendTrackTimes(track({ type: "joint", angles: { times: [0.1, 0.9] } })), [0.1, 0.9]);
  });

  test("bounds a continuous track by its start and end", () => {
    for (const type of ["aim", "compression", "goals", "level", "posture"])
      assert.deepEqual(custodyBendTrackTimes(track({ type, start: 0.2, end: 1.4 })), [0.2, 1.4]);
  });
});
