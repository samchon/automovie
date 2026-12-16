import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanCustody,
  AutoMovieMotionHumanEntry,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "../../primitives/human/authoring/index";
import type { AutoMovieMotionHumanThrowing } from "../../templates/activity/sport/AutoMovieMotionHumanThrowing";
import { admitHumanEntryBase } from "../action-entry/admitHumanEntryBase";
import { admitHumanEntryFreeHand } from "../action-entry/admitHumanEntryFreeHand";
import { admitHumanEntryHeld } from "../action-entry/admitHumanEntryHeld";
import { admitHumanEntryPlanted } from "../action-entry/admitHumanEntryPlanted";
import { prepareHumanBaseWithTail } from "../part-composition/prepareHumanBaseWithTail";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { THROW_CUTS } from "./THROW_CUTS";
import { prepareReleaseHand } from "./prepareReleaseHand";

/**
 * Deliver a sports ball one-handed from planted feet, with the parts of a
 * composing law (the report of the quantities it drew for the delivery's
 * inputs) joined after the delivery's own.
 */
export function throwingThrowObject(
  context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanThrowing.IThrow>,
  extra: readonly IAutoMovieMotionHumanPreparedPart[] = [],
): ReturnType<typeof AutoMovieMotionHumanAuthoring.prepareResult> {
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
  const entered: ReturnType<typeof admitHumanEntryBase> = admitHumanEntryBase(
    context,
    ["standing"],
  );
  if (!entered.success) return entered;
  const planted: ReturnType<typeof admitHumanEntryPlanted> = admitHumanEntryPlanted(
    context,
  );
  if (!planted.success) return planted;
  const hand: ReturnType<typeof admitHumanEntryHeld> = ball === undefined
    ? admitHumanEntryFreeHand(context, { side, axis: "side" })
    : admitHumanEntryHeld(context, { prop: ball, side, axis: "ball" });
  if (!hand.success) return hand;
  if (ball !== undefined && AutoMovieMotionHumanEntry.holding(context, ball).length > 1)
      return refuseHumanMotion({
        kind: "affordance",
        axis: "ball",
        value: ball,
        reason: `${ball} enters in both hands; this delivery uses one`,
        fix: `enter with ${ball} held solely in the ${side} hand`,
      });
  type Phase = "deliver" | "release";
  const timed: ReturnType<typeof AutoMovieMotionHumanPhases.sequenceResult<Phase>> = AutoMovieMotionHumanPhases.sequenceResult<Phase>(
    context,
    {
      phases: [
        { name: "deliver", length: deliver, fixed: true, event: false },
        { name: "release", length: recover, fixed: true },
      ],
    },
  );
  if (!timed.success) return timed;
  const phases: IAutoMovieMotionHumanPhases<Phase | "start" | "end"> = timed.value;
  const base: IAutoMovieMotionHumanPreparedPart =
    AutoMovieMotionHumanBase.entered(context, { phases });
  const arm: ReturnType<typeof AutoMovieMotionHumanReach.strike<Phase | "start" | "end">> =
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
          speed: AutoMovieCoreVector3.length(velocity),
        },
        impact: 1,
        through: AutoMovieCoreQuaternion.rotateVector(
          AutoMovieCoreQuaternion.inverse(release.rotation),
          AutoMovieCoreVector3.normalize(velocity),
        ),
        follow,
        start: "start",
        time: "release",
        end: "end",
      },
    );
  const launch: ReturnType<typeof AutoMovieMotionHumanCustody.prepareLaunch> | undefined =
    ball === undefined || !arm.success
      ? undefined
      : AutoMovieMotionHumanCustody.prepareLaunch(
          AutoMovieMotionHumanAuthoring.over(context, [base, arm.value]),
          {
            phases,
            prop: ball,
            sides: [side],
            time: "release",
            aim: { type: "velocity", velocity },
            followDisplayedHand: true,
          },
        );
  return prepareHumanBaseWithTail(context, {
    clocks: [phases],
    parts: [base],
    tails: [[
      arm,
      ...prepareReleaseHand(context, {
        phases,
        side,
        shape: "flat",
        start: "release",
      }, launch),
      ...extra,
    ]],
    decisive: "release",
    interrupts: THROW_CUTS,
  });
}
