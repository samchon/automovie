import type { IAutoMovieMotionPhraseDurations } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { motionHumanTiming } from "../../../../../packages/motions/src/compose/internal/motionHumanTiming";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * Check how a declared span contributes seconds to an action phrase.
 *
 * Scenarios:
 *
 * 1. Read a beat, a scaled beat, free-space travel, travel to a measured target,
 *    and sourced seconds from their selected timing laws.
 * 2. Read saved string and object forms and keep omitted phrase roles absent.
 * 3. Refuse a scaled pause outside its interval and explicit seconds with a blank
 *    source.
 */
export function test_motions_compose_human_timing(): void {
  const aimed: number = -0.30607 + 0.29727 * Math.log10(200) + 0.65 * 0.05;
  TestValidator.predicate(
    "each span follows its authored time",
    nclose(
      motionHumanTiming.seconds({ type: "pause", pause: "beat" }),
      0.4,
      1e-12,
    ) &&
      nclose(
        motionHumanTiming.seconds({
          type: "scaledPause",
          pause: "beat",
          scale: 1.25,
        }),
        0.5,
        1e-12,
      ) &&
      nclose(
        motionHumanTiming.seconds({ type: "travel", distance: 0.4 }),
        0.45,
        1e-12,
      ) &&
      nclose(
        motionHumanTiming.seconds({
          type: "travel",
          distance: 0.2,
          width: 0.05,
        }),
        aimed,
        1e-12,
      ) &&
      nclose(
        motionHumanTiming.seconds({
          type: "seconds",
          seconds: 0.75,
          source: "score",
        }),
        0.75,
        1e-12,
      ),
  );

  const phrase: IAutoMovieMotionPhraseDurations = motionHumanTiming.phrase({
    prepare: { distance: 0.4 },
    wait: { pause: "beat", scale: 1.25 },
    attack: { distance: 0.2, width: 0.05 },
    hold: { seconds: 0.75, source: "score" },
    retract: "beat",
  });
  TestValidator.predicate(
    "the saved roles keep their own clocks",
    nclose(phrase.prepare, 0.45, 1e-12) &&
      phrase.wait !== undefined &&
      nclose(phrase.wait, 0.5, 1e-12) &&
      nclose(phrase.attack, aimed, 1e-12) &&
      phrase.hold !== undefined &&
      nclose(phrase.hold, 0.75, 1e-12) &&
      nclose(phrase.retract, 0.4, 1e-12) &&
      phrase.follow === undefined,
  );
  TestValidator.predicate(
    "bad domain values refuse",
    throwsError(() =>
      motionHumanTiming.seconds({ pause: "beat", scale: 1.6 }),
    ) &&
      throwsError(
        () =>
          motionHumanTiming.seconds({
            type: "seconds",
            seconds: 0.75,
            source: " ",
          }),
        "state their source",
      ),
  );
}
