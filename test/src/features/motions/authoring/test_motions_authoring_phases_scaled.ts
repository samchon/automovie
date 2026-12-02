import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesScaled,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../internal/captureRefusal";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Prepare body-scaled reach and sequence durations in action seconds.
 *
 * Scenarios:
 * 1. Reference hip height keeps 0.75 s. Four times that height doubles the
 *    approach and its default release. A scaled explicit release uses stature.
 * 2. A pace of two halves a moving hip-scaled phase and a still stature-scaled
 *    hold. The fixed leg-scaled phase uses the sum of thigh and shank.
 * 3. A zero duration keeps its boundary even at the smallest positive reference.
 * 4. A negative duration and a nonpositive reference refuse on their own fields.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names body measures, fixed and paced phases, the zero boundary and refusal axes.
 * @evidence contracts/development/testing.md#behavioral-verification Builds public reach and sequence phases from typed measure and pace inputs, then reads named times and the invalid duration and reference results.
 * @evidence contracts/development/testing.md#independent-expectations Fourfold hip height doubles duration by the square-root rule. Thigh plus shank determines the leg scale and the explicit pace halves the moving and still durations.
 */
export async function test_motions_authoring_phases_scaled(): Promise<void> {
  const fixture: IAutoMovieMotionHumanActionContext = motionActionContext(
    await humanFixtureBody("m-average"),
    {},
    { offset: 8 },
  );
  const reference: IAutoMovieMotionHumanActionContext = {
    ...fixture,
    body: {
      ...fixture.body,
      measure: {
        ...fixture.body.measure,
        hipHeight: 0.75,
        thigh: 0.375,
        shank: 0.5,
        stature: 1.75,
      },
    },
  };
  const taller: IAutoMovieMotionHumanActionContext = {
    ...reference,
    body: {
      ...reference.body,
      measure: { ...reference.body.measure, hipHeight: 3 },
    },
  };
  const hip: IAutoMovieMotionHumanPhasesScaled = {
    type: "scaled",
    by: "hipHeight",
    duration: 0.75,
    reference: 0.75,
  };
  const stature: IAutoMovieMotionHumanPhasesScaled = {
    type: "scaled",
    by: "stature",
    duration: 2,
    reference: 7,
  };
  const shorterReach: IAutoMovieMotionHumanPhases =
    AutoMovieMotionHumanPhases.of(reference, { approach: hip });
  const tallerReach: IAutoMovieMotionHumanPhases =
    AutoMovieMotionHumanPhases.of(taller, { approach: hip, hold: 0.25 });
  const explicitRelease: IAutoMovieMotionHumanPhases =
    AutoMovieMotionHumanPhases.of(taller, { approach: hip, release: stature });
  const tolerance: number = 1e-12;
  TestValidator.predicate(
    "reference hip height keeps the authored approach length",
    nclose(shorterReach.time("contact"), 0.75, tolerance),
  );
  TestValidator.predicate(
    "four times the hip height doubles the approach and default release",
    nclose(tallerReach.time("contact"), 1.5, tolerance) &&
      nclose(tallerReach.time("release"), 1.75, tolerance) &&
      nclose(tallerReach.end, 3.25, tolerance),
  );
  TestValidator.predicate(
    "the explicit stature-scaled release lasts one second",
    nclose(explicitRelease.time("release"), 1.5, tolerance) &&
      nclose(explicitRelease.end, 2.5, tolerance),
  );

  const sequence: IAutoMovieMotionHumanPhases<
    "move" | "plant" | "hold" | "marker" | "end" | "start"
  > = AutoMovieMotionHumanPhases.sequence(taller, {
    manner: { pace: 2 },
    phases: [
      { name: "move", length: hip },
      {
        name: "plant",
        length: {
          type: "scaled",
          by: "legLength",
          duration: 0.5,
          reference: 0.21875,
        },
        fixed: true,
      },
      { name: "hold", length: stature, still: true },
      {
        name: "marker",
        length: { ...hip, duration: 0, reference: Number.MIN_VALUE },
      },
    ],
  });
  TestValidator.predicate(
    "moving, fixed and still lengths are 0.75 s, 1 s and 0.5 s",
    nclose(sequence.time("plant"), 0.75, tolerance) &&
      nclose(sequence.time("hold"), 1.75, tolerance) &&
      nclose(sequence.time("marker"), 2.25, tolerance) &&
      nclose(sequence.end, 2.25, tolerance) &&
      sequence.uses === undefined,
  );

  const duration: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanPhases.of(taller, {
        approach: hip,
        release: { ...hip, duration: -0.25 },
      }),
  );
  TestValidator.predicate(
    "a negative base duration reports the unscaled input in seconds",
    duration?.kind === "parameter" &&
      duration.axis === "spec.release.duration" &&
      duration.value === -0.25 &&
      duration.feasible?.kind === "range" &&
      duration.feasible.minimum === 0 &&
      duration.feasible.maximum === null &&
      duration.feasible.unit === "s" &&
      duration.feasible.open === undefined,
  );

  const size: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanPhases.sequence(taller, {
        phases: [
          { name: "move", length: hip },
          { name: "marker", length: { ...hip, duration: 0, reference: 0 } },
        ],
      }),
  );
  TestValidator.predicate(
    "even an empty scaled phase needs a positive reference in metres",
    size?.kind === "parameter" &&
      size.axis === "phases[1].length.reference" &&
      size.value === 0 &&
      size.feasible?.kind === "range" &&
      size.feasible.minimum === 0 &&
      size.feasible.maximum === null &&
      size.feasible.unit === "m" &&
      size.feasible.open === "minimum",
  );
}
