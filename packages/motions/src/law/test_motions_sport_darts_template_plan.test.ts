import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanDarts,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Release a held sporting dart on its authored delivery cue.
 *
 * Scenarios:
 *
 * 1. A right-hand delivery releases at 0.5 s, ends its grip there, and
 *    allows a standing cut during recovery. Replay the release with one seed
 *    and sample the three authored elbow keys out of order. The hand opens
 *    during the 0.125 s follow-through even with a long recovery.
 * 2. The same sporting dart outside the throwing hand is refused at entry.
 * 3. A zero flight time is refused beside the admitted positive time.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the delivery clock, custody, authored poses and refusals.
 * @evidence contracts/development/testing.md#behavioral-verification A stored thrower and a dart in a placed hand exercise the public template and evaluator.
 * @evidence contracts/development/testing.md#independent-expectations Authored phase lengths and elbow angles determine the exact key seconds and values. A zero flight time has no admitted projectile interval.
 */
export async function test_motions_sport_darts_template_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const identity: IAutoMovieRigidTransform = {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const options: motionActionContext.IOptions = {
    offset: 4,
    seed: "darts",
    props: [
      { subject: "dart", frame: identity, points: {} },
      {
        subject: "board",
        frame: { ...identity, position: { x: 0, y: 1.7, z: 2.5 } },
        points: {
          bull: { point: identity.position, normal: { x: 0, y: 0, z: -1 } },
        },
      },
    ],
    holds: { right: "dart" },
    carried: { right: { ...identity, position: { x: 0, y: 0, z: 0.05 } } },
  };
  const params: AutoMovieMotionHumanDarts.IThrow = {
    dart: "dart",
    side: "right",
    board: { type: "site", entity: "board", site: "bull" },
    flight: 0.25,
    prepare: 0.375,
    deliver: 0.125,
    follow: 0.125,
    recover: 1.375,
    ready: { rightUpperArm: [65, 0, 0], rightLowerArm: [100, 0, 0] },
    released: { rightUpperArm: [65, 0, 0], rightLowerArm: [55, 0, 0] },
    followed: { rightUpperArm: [65, 0, 0], rightLowerArm: [30, 0, 0] },
  };
  const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanDarts.throwDart(
    motionActionContext(body, params, options),
  );
  const beats = [
    ["ready", 0.375],
    ["release", 0.5],
    ["relax", 0.625],
  ] as const;
  TestValidator.equals(
    "delivery cues",
    plan.events.map(({ name }) => name),
    ["ready", "release", "relax"],
  );
  for (const [name, seconds] of beats)
    TestValidator.predicate(
      name,
      nclose(plan.events.find((event) => event.name === name)!.time, seconds, 1e-9),
    );
  TestValidator.predicate(
    "two-second delivery and recovery",
    nclose(plan.end, 2, 1e-9),
  );
  TestValidator.equals("decisive cue", plan.decisive, "release");
  TestValidator.equals(
    "one sporting dart leaves",
    plan.launches.map(({ prop }) => prop),
    ["dart"],
  );
  const launch = plan.launches[0]!;
  TestValidator.predicate(
    "the launch uses the release cue",
    nclose(launch.time, 0.5, 1e-9),
  );
  const grip = plan.contacts.filter(({ kind }) => kind === "grip");
  TestValidator.equals(
    "one right-hand grip",
    grip.map(({ part }) => part),
    ["rightHand"],
  );
  TestValidator.predicate(
    "custody ends on launch and stays released",
    grip[0]!.start === 0 &&
      nclose(grip[0]!.end * 2, 0.5, 1e-9) &&
      plan.holds.length === 0,
  );
  TestValidator.equals(
    "standing cut begins in recovery",
    plan.interrupts.stand?.[0]?.window,
    {
      start: "relax",
      end: 1,
    },
  );
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  for (const [time, angle] of [
    [0.625, 30],
    [0.375, 100],
    [0.5, 55],
    [0.625, 30],
  ] as const)
    TestValidator.predicate(
      `throwing elbow at ${time} s`,
      nclose(read(time, []).joints.rightLowerArm![0], angle, 1e-6),
    );
  TestValidator.predicate(
    "the index opens during follow-through even with a long recovery",
    nclose(read(0.5625, []).joints.rightIndexProximal![0], 0, 1e-6),
  );
  const replay = AutoMovieMotionHumanDarts.throwDart(
    motionActionContext(body, params, options),
  ).launches[0]!;
  TestValidator.predicate(
    "the same seed replays the launch",
    vclose(launch.velocity, replay.velocity),
  );
  const unheld: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanDarts.throwDart(
        motionActionContext(body, params, { ...options, holds: {} }),
      ),
  );
  TestValidator.equals(
    "unheld dart",
    [unheld?.kind, unheld?.axis],
    ["affordance", "dart"],
  );
  const zero: AutoMovieMotionHumanRefusal | null = captureRefusal(
    AutoMovieMotionHumanRefusal,
    () =>
      AutoMovieMotionHumanDarts.throwDart(
        motionActionContext(body, { ...params, flight: 0 }, options),
      ),
  );
  TestValidator.equals(
    "zero flight time",
    [zero?.kind, zero?.axis],
    ["parameter", "aim.seconds"],
  );
}
