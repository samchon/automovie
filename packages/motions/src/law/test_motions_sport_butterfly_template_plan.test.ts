import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanSwimming,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Keep the butterfly's measured arm and kick cues on the bout clock.
 *
 * Scenarios:
 *
 * 1. Run two V50 cycles at an occurrence offset of 3 s. Check the numbered
 *    cues, then the immersed finish and its cut with no dry contacts.
 * 2. Replay the cue clock with another seed. Sample the first kick at the
 *    same phase in both cycles and reverse the sampling order.
 * 3. Admit one cycle and refuse a dry entry, either occupied hand, zero
 *    cycles and a tempo adjacent to the admitted 1.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the measured cues, replay and entry refusals.
 * @evidence contracts/development/testing.md#behavioral-verification A stored swimmer and public template and evaluator expose the clock, cut, contacts and pose.
 * @evidence contracts/development/testing.md#independent-expectations Chollet et al. fix the cadence, beat positions and two bilateral kicks. The in-place bout repeats the same position and pose at the same phase.
 */
export async function test_motions_sport_butterfly_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanSwimming.IButterfly = {
    cycles: 2,
    water: 0.8,
  };
  const options: motionActionContext.IOptions = {
    posture: {
      root: { x: 0, y: 0.8, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: body.relaxed,
      limbs: {},
    },
    base: { kind: "immersed" },
    supports: [],
    tempo: 1,
    offset: 3,
  };
  // Chollet et al. (2006), Tables 1 to 3, V50.
  const period: number = 60 / 53.3;
  const beats = [
    ["stroke", 0],
    ["armEntry", 0],
    ["kickDown1_", 0.01],
    ["kickUp1_", 0.182],
    ["armPull", 0.263],
    ["kickDown2_", 0.478],
    ["armPush", 0.507],
    ["kickUp2_", 0.704],
    ["armRecovery", 0.728],
  ] as const;
  for (const seed of ["one", "two"]) {
    let waterReads: number = 0;
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanSwimming.butterfly(
        motionActionContext(
          body,
          {
            cycles: params.cycles,
            get water(): number {
              waterReads++;
              return params.water;
            },
          },
          { ...options, seed },
        ),
      );
    TestValidator.equals(
      "all cue names",
      plan.events.map(({ name }) => name),
      [
        ...beats.map(([name]) => `${name}1`),
        ...beats.map(([name]) => `${name}2`),
        "relax",
      ],
    );
    for (const cycle of [0, 1])
      for (const [name, share] of beats)
        TestValidator.predicate(
          `${name} at V50, cycle ${cycle + 1}`,
          nclose(
            plan.events.find((event) => event.name === `${name}${cycle + 1}`)!.time,
            (cycle + share) * period,
            1e-9,
          ),
        );
    TestValidator.predicate(
      "relax ends the bout",
      nclose(plan.end, 2 * period, 1e-9),
    );
    TestValidator.predicate(
      "relax event is at the end",
      nclose(plan.events.at(-1)!.time, 2 * period, 1e-9),
    );
    TestValidator.equals("immersed finish", plan.ends?.kind, "immersed");
    TestValidator.equals("no dry contact", plan.contacts, []);
    TestValidator.equals("surface action family", plan.family, "swim");
    TestValidator.equals(
      "next stroke can enter at relax",
      plan.interrupts.swim?.[0]?.window,
      { start: "relax", end: 1 },
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const first: number = 0.01 * period;
    const bent: IAutoMovieMotionHumanPosture = read(period + first, []);
    const extended: IAutoMovieMotionHumanPosture = read(0.182 * period, []);
    const replayed: IAutoMovieMotionHumanPosture = read(first, []);
    for (const knee of ["leftLowerLeg", "rightLowerLeg"] as const) {
      TestValidator.predicate(
        `${knee} extends during the first undulation`,
        bent.joints[knee]![0] > extended.joints[knee]![0],
      );
      TestValidator.predicate(
        `${knee} repeats at the next cycle's same phase`,
        nclose(bent.joints[knee]![0], replayed.joints[knee]![0]),
      );
    }
    TestValidator.predicate(
      "the repeated phase keeps its in-place root",
      vclose(bent.root, replayed.root),
    );
    TestValidator.equals(
      "sampling does not reread the water plane",
      waterReads,
      1,
    );
  }
  const one: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanSwimming.butterfly(
    motionActionContext(body, { ...params, cycles: 1 }, options),
  );
  TestValidator.predicate(
    "one cycle is admitted",
    nclose(one.end, period, 1e-9),
  );
  for (const [cycles, overrides, kind, axis] of [
    [1, { base: { kind: "standing" } }, "base", "base"],
    [1, { holds: { left: "prop" } }, "affordance", "leftHand"],
    [1, { holds: { right: "prop" } }, "affordance", "rightHand"],
    [0, {}, "parameter", "cycles"],
    [1, { tempo: 1.01 }, "parameter", "tempo"],
  ] as const) {
    const refusal: AutoMovieMotionHumanRefusal | null = captureRefusal(
      AutoMovieMotionHumanRefusal,
      () =>
        AutoMovieMotionHumanSwimming.butterfly(
          motionActionContext(
            body,
            { ...params, cycles },
            { ...options, ...overrides },
          ),
        ),
    );
    TestValidator.equals(
      `refuses ${axis}`,
      [refusal?.kind, refusal?.axis],
      [kind, axis],
    );
  }
}
