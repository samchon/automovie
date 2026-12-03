import { TestValidator } from "@nestia/e2e";

import { humanTimingSeconds } from "../../../../../packages/motions/src/compose/internal/humanTimingSeconds";
import { nclose } from "../../internal/nclose";
import { throwsError } from "../../internal/throwsError";

/**
 * Check how a declared span contributes seconds to an action phrase.
 *
 * Scenarios:
 *
 * 1. Read a beat, a scaled beat, free-space travel, travel to a measured target,
 *    and sourced seconds from their selected timing laws.
 * 2. Read saved string and object forms.
 * 3. Refuse a scaled pause outside its interval and explicit seconds with a blank
 *    source.
 */
export function test_motions_compose_human_timing(): void {
  const aimed: number = -0.30607 + 0.29727 * Math.log10(200) + 0.65 * 0.05;
  TestValidator.predicate(
    "each span follows its authored time",
    nclose(
      humanTimingSeconds({ type: "pause", pause: "beat" }),
      0.4,
      1e-12,
    ) &&
      nclose(
        humanTimingSeconds({
          type: "scaledPause",
          pause: "beat",
          scale: 1.25,
        }),
        0.5,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({ type: "travel", distance: 0.4 }),
        0.45,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({
          type: "travel",
          distance: 0.2,
          width: 0.05,
        }),
        aimed,
        1e-12,
      ) &&
      nclose(
        humanTimingSeconds({
          type: "seconds",
          seconds: 0.75,
          source: "score",
        }),
        0.75,
        1e-12,
      ),
  );

  TestValidator.predicate(
    "saved forms preserve their timing",
    nclose(humanTimingSeconds({ distance: 0.4 }), 0.45, 1e-12) &&
      nclose(humanTimingSeconds({ pause: "beat", scale: 1.25 }), 0.5, 1e-12) &&
      nclose(humanTimingSeconds({ distance: 0.2, width: 0.05 }), aimed, 1e-12) &&
      nclose(humanTimingSeconds({ seconds: 0.75, source: "score" }), 0.75, 1e-12) &&
      nclose(humanTimingSeconds("beat"), 0.4, 1e-12),
  );
  TestValidator.predicate(
    "bad domain values refuse",
    throwsError(() =>
      humanTimingSeconds({ pause: "beat", scale: 1.6 }),
    ) &&
      throwsError(
        () =>
          humanTimingSeconds({
            type: "seconds",
            seconds: 0.75,
            source: " ",
          }),
        "state their source",
      ),
  );
}
