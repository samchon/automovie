import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { standingPerformanceState } from "../../../../../tooling/test-runner/src/support/motions/standingPerformanceState";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { prepareHumanPlaceCue } from "./prepareHumanPlaceCue";

test("reads a named cue track and refuses an unknown one with the known tracks", async () => {
  const { state } = await standingPerformanceState();
  const cues = { drum: [{ name: "beat", time: 1 }] };
  const place = prepareHumanPlaceCue({ ...state, cues }, (id: string): string => `${id} track`);
  assert.equal(place("drum"), cues.drum);
  try {
    place("bell");
    assert.fail("expected a refusal");
  } catch (error) {
    assert.ok(error instanceof AutoMovieMotionHumanRefusal);
    assert.match(error.message, /bell/);
  }
});
