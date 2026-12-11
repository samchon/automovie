import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieResult,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanHand,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../authoring/index";
import type { AutoMovieMotionHumanThrowing } from "../../sport/AutoMovieMotionHumanThrowing";
import { THROW_CUTS } from "./THROW_CUTS";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Deliver a sports ball one-handed from planted feet, with the parts of a
 * composing law (the report of the quantities it drew for the delivery's
 * inputs) joined after the delivery's own.
 */
export function throwingThrowObject(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanThrowing.IThrow>,
  extra: readonly IAutoMovieMotionHumanPreparedPart[] = [],
): IAutoMovieResult<IAutoMovieMotionHumanPrepared, IAutoMovieMotionError, null> {
  const { side, ball, release, velocity, deliver, recover, follow } =
    context.params;
  if (context.carrier !== undefined)
    return refuseHumanMotion({
      kind: "base",
      axis: "over",
      value: context.carrier.name,
      reason: "the delivery needs a planted standing base through recovery",
      fix: "place the delivery after a planted stand",
    });
  AutoMovieMotionHumanEntry.base(context, ["standing"]);
  AutoMovieMotionHumanEntry.planted(context);
  if (ball === undefined)
    AutoMovieMotionHumanEntry.free(context, { side, axis: "side" });
  else {
    AutoMovieMotionHumanEntry.held(context, {
      prop: ball,
      side,
      axis: "ball",
    });
    if (AutoMovieMotionHumanEntry.holding(context, ball).length > 1)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "ball",
        value: ball,
        reason: `${ball} enters in both hands; this delivery uses one`,
        fix: `enter with ${ball} held solely in the ${side} hand`,
      });
  }
  const phases: IAutoMovieMotionHumanPhases<
    "start" | "deliver" | "release" | "end"
  > = AutoMovieMotionHumanPhases.sequence(context, {
    phases: [
      { name: "deliver", length: deliver, fixed: true, event: false },
      { name: "release", length: recover, fixed: true },
    ],
  });
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const arm: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanReach.strike(
      AutoMovieMotionHumanAuthoring.over(context, [base]),
      {
        phases,
        side,
        limb: `${side}Arm`,
        goal: {
          effector:
            ball === undefined
              ? { type: "hand", side }
              : { type: "held", prop: ball },
          target: { type: "world", transform: release },
        },
        drive: {
          type: "speed",
          speed: AutoMovieEngineVector3.length(velocity),
        },
        impact: 1,
        through: AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.inverse(release.rotation),
          AutoMovieEngineVector3.normalize(velocity),
        ),
        follow,
        start: "start",
        time: "release",
        end: "end",
      },
    );
  const launch: IAutoMovieMotionHumanPreparedPart | undefined =
    ball === undefined
      ? undefined
      : AutoMovieMotionHumanCustody.launch(
          AutoMovieMotionHumanAuthoring.over(context, [base, arm]),
          {
            phases,
            prop: ball,
            sides: [side],
            time: "release",
            aim: { type: "velocity", velocity },
            followDisplayedHand: true,
          },
        );
  return { success: true, value: AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base,
    parts: [
      arm,
      ...(launch === undefined ? [] : [launch]),
      AutoMovieMotionHumanHand.shape(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
      }),
      ...extra,
    ],
    decisive: "release",
    interrupts: THROW_CUTS,
  }) };
}
