import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { planHumanAction } from "../../../../../packages/motions/src/internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../../../../../packages/motions/src/internal/action-preparation/prepareHumanPlan";
import { planBallSport } from "../../../../../packages/motions/src/internal/ball-sport/planBallSport";
import { assertTakeClean } from "../../internal/assertTakeClean";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";

/**
 * Volleyball's ready stance (`ballSport` `ready`) holds the hands open and
 * apart with the forearms forward and both hands free.
 *
 * On the stored m-average body, a 0.6 s ready stance facing +z. The bounds are
 * the kind's contract in `IAutoMovieMotionHumanBallSport`: each hand before
 * its own shoulder, the forearms forward.
 *
 * Scenarios:
 *
 * 1. At the hold's middle the wrists stand at least 0.8 of the shoulder joints'
 *    spacing apart: each hand before its own shoulder.
 * 2. At the hold's middle each forearm, elbow to wrist, points within 45 degrees
 *    of the heading.
 * 3. The whole take passes the motion audit at 24 Hz, so neither hand cuts
 *    into the other or the body.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Specifies wrist separation, forearm heading and whole-take audit.
 * @evidence contracts/development/testing.md#behavioral-verification Plays the ready plan on a stored body and reads the displayed hands and elbows and the shipped audit.
 * @evidence contracts/development/testing.md#independent-expectations Shoulder spacing and the court-facing axis set the wrist separation and forearm bounds.
 */
export async function test_motions_sport_ball_sport_ready(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "ready",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "ballSport",
        template: ready,
        params: { hold: 0.6 },
      }).node,
    });
  const middle: IAutoMovieResolvedBones =
    performance.bones("a")(performance.end / 2);
  function at(bone: AutoMovieHumanoidBone): IAutoMovieVector3 {
    return middle[AutoMovieEngineBoneIndex[bone]]!.worldPosition;
  }

  // 1.
  const hands: number = AutoMovieEngineVector3.distance(
    at("leftHand"),
    at("rightHand"),
  );
  const shoulders: number = AutoMovieEngineVector3.distance(
    at("leftUpperArm"),
    at("rightUpperArm"),
  );
  TestValidator.predicate(
    `the wrists stand apart (${(hands / shoulders).toFixed(2)} of the shoulders)`,
    hands >= 0.8 * shoulders,
  );

  // 2.
  for (const side of ["left", "right"] as const) {
    const forearm: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      at(`${side}Hand`),
      at(`${side}LowerArm`),
    );
    const off: number =
      (Math.acos(forearm.z / AutoMovieEngineVector3.length(forearm)) * 180) /
      Math.PI;
    TestValidator.predicate(
      `the ${side} forearm points forward (${off.toFixed(1)} degrees off the heading)`,
      off <= 45,
    );
  }

  // 3.
  assertTakeClean("the ready stance", performance);
}

/** Play the volleyball plan on its fitted clock so the audit reads its pose. */
function ready(
  context: IAutoMovieMotionHumanActionContext<
    Pick<IAutoMovieMotionHumanBallSport.IParams, "hold">
  >,
): IAutoMovieMotionHumanPrepared {
  const plan = planBallSport({
    ...context,
    params: { ...context.params, kind: "ready" },
  });
  if ("tracks" in plan) return plan;
  const phases = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [{ name: "readySpan", length: plan.end, fixed: true, event: false }],
  });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: prepareHumanPlan(planHumanAction(plan, context)),
    decisive: "stroke",
    parts: [],
  });
}
