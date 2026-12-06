import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanWalkGait,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { MOTION_MANNER_PRESETS } from "../phase-clock/MOTION_MANNER_PRESETS";
import { walkClockWeary } from "./walkClockWeary";

/** The weary manner's pace, which full fatigue reaches. */
const WEARY: number = MOTION_MANNER_PRESETS.weary.pace!;

function context(fatigue: number | undefined): IAutoMovieMotionHumanActionContext {
  return {
    attributes: fatigue === undefined ? undefined : { fatigue },
  } as unknown as IAutoMovieMotionHumanActionContext;
}

const DRAWN = {} as IAutoMovieMotionHumanWalkGait;
const CALLED = { called: true } as IAutoMovieMotionHumanWalkGait;

describe("walkClockWeary", () => {
  test("walks a fresh member at full speed", () => {
    assert.equal(walkClockWeary(context(undefined), DRAWN), 1);
    assert.equal(walkClockWeary(context(0), DRAWN), 1);
  });

  test("slows a tiring member linearly to the weary pace", () => {
    assert.ok(Math.abs(walkClockWeary(context(1), DRAWN) - WEARY) <= 1e-15);
    assert.ok(Math.abs(walkClockWeary(context(0.5), DRAWN) - (1 + WEARY) / 2) <= 1e-15);
  });

  test("keeps a cadenced gait's count however tired the member is", () => {
    assert.equal(walkClockWeary(context(1), CALLED), 1);
  });
});
