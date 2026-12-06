import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanVariationProfile,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanLocomotion,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Expose the measured body profiles on the authored travel clock.
 *
 * Scenarios:
 *
 * 1. Each profile selects its cohort's step length and cadence while the
 *    wait, deadline and final hold keep their authored seconds.
 * 2. The same seed replays the local foot cues at another film offset. The
 *    entry waits, the root travels, and repeated reads agree after an
 *    interleaved later read.
 * 3. The toddler's lower age boundary is admitted. A smaller age and a
 *    profiled run refuse on their respective axes.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the cohort measurements, walk clock, replay and refusal cases.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the public travel template and evaluator on an in-memory standing entry.
 * @evidence contracts/development/testing.md#independent-expectations The cohort studies and authored phase lengths supply the expectations.
 */
export async function test_motions_locomotion_body_profile_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const request: AutoMovieMotionHumanLocomotion.ITravel = {
    mode: "walk",
    path: [{ x: 0, y: 0, z: 3 }],
    wait: 0.5,
    seconds: 8,
    hold: 0.25,
  };
  for (const { profile, step, cadence } of COHORTS) {
    const label: string = profile.kind;
    const params: AutoMovieMotionHumanLocomotion.ITravel = {
      ...request,
      profile,
    };
    const context = motionActionContext(body, params, {
      offset: 3,
      tempo: 1.3,
    });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanLocomotion.travel(context);
    const replay: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanLocomotion.travel(
        motionActionContext(body, params, {
          offset: 5,
          tempo: 1.3,
        }),
      );
    const second = (name: string): number =>
      plan.events.find((event) => event.name === name)?.time ?? -1;
    const arrive: number = second("arrive");
    TestValidator.predicate(
      `${label} keeps the fixed authored clock through settlement`,
      nclose(second("move"), 0.5) &&
        nclose(second("hold"), 8.5) &&
        nclose(plan.end, 8.75) &&
        arrive > 0.5 &&
        arrive <= 8.5,
    );
    TestValidator.predicate(
      `${label} publishes the two cohort measurements`,
      plan.variations.some(({ key, value, source }) =>
        key === "variation.profile.step" && source.type === "cited" && nclose(value, step),
      ) &&
        plan.variations.some(({ key, value, source }) =>
          key === "variation.profile.cadence" && source.type === "cited" && nclose(value, cadence),
        ),
    );
    TestValidator.predicate(
      `${label} replays its foot cues at another film offset`,
      plan.events.some(({ name }) => /HeelStrike\d+$/.test(name)) &&
        plan.events.length === replay.events.length &&
        plan.events.every(({ name, time }, index) =>
          name === replay.events[index]!.name && nclose(time, replay.events[index]!.time),
        ),
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
    const middle: number = (0.5 + arrive) / 2;
    const moving: IAutoMovieMotionHumanPosture = read(
      middle,
      [],
      undefined,
      entry,
    );
    TestValidator.predicate(
      `${label} waits, travels forward, and settles with both feet planted`,
      vclose(read(0.25, [], undefined, entry).root, entry.root) &&
        moving.root.z > entry.root.z &&
        read(8.6, [], undefined, entry).root.z > moving.root.z &&
        (["leftFoot", "rightFoot"] as const).every((foot) =>
          plan.contacts.some(({ kind, part, start, end }) =>
            kind === "plant" && part === foot && start * plan.end <= 8.6 && end * plan.end > 8.6,
          ),
        ),
    );
    TestValidator.predicate(
      `${label} pose replays after an interleaved read`,
      vclose(read(middle, [], undefined, entry).root, moving.root),
    );
  }

  for (const [mode, age, axis] of [
    ["walk", 1.99, "age"],
    ["run", 2, "profile"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanLocomotion.travel(
          motionActionContext(body, {
            ...request,
            mode,
            profile: { kind: "toddler", age },
          }),
        ),
    );
    TestValidator.equals(
      `${axis} refusal`,
      [refusal?.kind, refusal?.axis],
      ["parameter", axis],
    );
  }
}

/** Comfortable step length (metres) and cadence (steps per minute). */
interface ICohort {
  profile: IAutoMovieMotionHumanVariationProfile;
  step: number;
  cadence: number;
}

const COHORTS: readonly ICohort[] = [
  // Rygelová et al. (2023), doi:10.1371/journal.pone.0285558, age 2.
  { profile: { kind: "toddler", age: 2 }, step: 0.34, cadence: 60 / 0.38 },
  // Lythgo et al. (2011), doi:10.1016/j.gaitpost.2010.09.017, age 8.
  { profile: { kind: "child", age: 8 }, step: 0.631, cadence: 130.8 },
  // Gait Parameters in Healthy Older Adults in Korea, PMC11824536, Table 2.
  { profile: { kind: "elderly", age: 75 }, step: 0.5169, cadence: 104.47 },
  // Kinetic Gait Parameters in Unilateral Lower Limb Amputations, Table 2.
  { profile: { kind: "prosthetic", side: "left" }, step: 0.6669, cadence: 103.7823 },
  // Kinematic Analysis of Gait in Pregnancy, PMC3572696, Table 1.
  { profile: { kind: "pregnant", week: 25 }, step: 0.63, cadence: 120 / 1.081 },
  // Pataky et al. (2014), doi:10.1002/oby.20514, BMI [35, 40).
  { profile: { kind: "obese", bmi: 35 }, step: 0.63, cadence: 109 },
];
