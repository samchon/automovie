import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IWalkTempoClockStep } from "./IWalkTempoClockStep";
import { invertWalkTempoStep } from "./invertWalkTempoStep";
import { WALK_TEMPO_TIME_RESOLUTION } from "./WALK_TEMPO_TIME_RESOLUTION";
import { walkTempoStepProgress } from "./walkTempoStepProgress";

/** A planned step stretched to `lasts` film seconds, as the clock prepares it. */
function step(planned: number, lasts: number): IWalkTempoClockStep {
  return {
    plan: 0,
    film: 0,
    amplitude: 2 * (planned / lasts - 1),
    halfPlan: planned / 2,
    midRate: (2 * planned - lasts) / lasts,
    lasts,
  };
}

describe("invertWalkTempoStep", () => {
  test("inverts the step's integral within the film resolution", () => {
    for (const [planned, lasts] of [
      [1, 0.125],
      [1, 1.25],
      [0.5, 0.55],
      [1, 1.999],
    ] as const) {
      const s: IWalkTempoClockStep = step(planned, lasts);
      for (const share of [0.02, 0.25, 0.5, 0.731, 0.98]) {
        const elapsed: number = lasts * walkTempoStepProgress(s.amplitude, share);
        assert.ok(
          Math.abs(invertWalkTempoStep(s, elapsed) - share * lasts) <= WALK_TEMPO_TIME_RESOLUTION,
          `${planned} s in ${lasts} s at share ${share}`,
        );
      }
    }
  });

  test("returns the elapsed plan seconds of an unwarped step exactly", () => {
    const s: IWalkTempoClockStep = step(0.8, 0.8);
    for (const elapsed of [0.1, 0.4, 0.79]) assert.equal(invertWalkTempoStep(s, elapsed), elapsed);
  });
});
