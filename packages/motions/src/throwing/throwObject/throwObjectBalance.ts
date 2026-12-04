import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanArmMoveMove } from "../../internal/arm-motion-phrases/prepareHumanArmMoveMove";
import { prepareHumanArmTargetOrigin } from "../../compose/internal/prepareHumanArmTargetOrigin";
import { prepareMotionClock } from "../../internal/floor-support/kneeling/prepareMotionClock";
import { HumanHand } from "../../posture/internal/HumanHand";
import { prepareHumanFramePoint } from "../../internal/reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../internal/body-kinematics/prepareResolveHumanPosture";

/*
 * The balance arm's primitive.
 * Parameter context: The delivery's context.
 * Parameter clock: The delivery's clock: `windup`, `cocked`, `recover` and `end`.
 * Returns: The primitive for a bowling delivery's free arm; none for another
 * style.
 */
export function throwObjectBalance(
  context: Pick<
    IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
    OfContext
  >,
  clock: IAutoMovieMotionClock,
): IAutoMovieMotionHumanPrimitive[] {
  if (context.params.style !== "bowling") return [];
  const side: AutoMovieHumanSide =
    (context.params.hand ?? "right") === "left" ? "right" : "left";
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const handBone: AutoMovieHumanoidBone =
    side === "left" ? "leftHand" : "rightHand";
  return [
    prepareHumanArmMoveMove({
      body,
      side,
      start: 0,
      end: clock.end,
      origin: prepareHumanArmTargetOrigin(body, side, "palm")(
        preparePoseBones(body, [handBone])(context.entry.pose),
        {
          origin: context.entry.posture.root,
          yaw: context.entry.posture.yaw,
        },
      ),
      target: prepareTarget(body, side),
      fingerShape: { shape: "relaxed" },
      weight: prepareWeight(clock),
    }),
  ];
}

/*
 * The balance hand's target under a posture.
 */
function prepareTarget(
  body: IAutoMovieMotionHumanActionContext["body"],
  side: AutoMovieHumanSide,
): (
  posture: IAutoMovieMotionHumanPosture,
) => IAutoMovieMotionHumanArmTarget.ITarget {
  const arm: number = body.measure.upperArm + body.measure.forearm;
  const out: number = side === "left" ? 1 : -1;
  const shoulderBone: AutoMovieHumanoidBone =
    side === "left" ? "leftUpperArm" : "rightUpperArm";
  const index: number = AutoMovieEngineBoneIndex[shoulderBone];
  const resolve = prepareResolveHumanPosture(body);
  const frames = preparePoseBones(body, [shoulderBone]);
  const rotation = HumanHand.prepareRotation(side);
  const reach: IAutoMovieVector3 = {
    x: out * throwObjectBalance.REACH * arm,
    y: -throwObjectBalance.DROP * arm,
    z: throwObjectBalance.AHEAD * arm,
  };
  const aside: IAutoMovieVector3 = { x: out, y: 0, z: 0 };
  const under: IAutoMovieVector3 = { x: 0, y: -0.15 * arm, z: -0.15 * arm };
  const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const down: IAutoMovieVector3 = { x: 0, y: -1, z: 0 };
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): IAutoMovieMotionHumanArmTarget.ITarget => {
    const shoulder: IAutoMovieVector3 = frames(
      resolve({ ...posture, limbs: {} }).pose,
    )[index]!.worldPosition;
    const point: IAutoMovieVector3 = prepareHumanFramePoint({
      origin: shoulder,
      yaw: posture.yaw,
    })(reach);
    const direction = prepareHumanFramePoint({
      origin: zero,
      yaw: posture.yaw,
    });
    return {
      surface: "palm",
      shape: "relaxed",
      point,
      rotation: rotation({ fingers: direction(aside), palm: down }),
      // The elbow halfway out, a little below and behind the line.
      bend: AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.prepareLerp(shoulder, point)(0.5),
        direction(under),
      ),
    };
  };
}

/*
 * The balance hand's weight: in over the windup and out over the recovery.
 */
function prepareWeight(clock: IAutoMovieMotionClock): (t: number) => number {
  const rise = prepareMotionClock(clock, "windup", "cocked").linear;
  const fall = prepareMotionClock(clock, "recover", "end").linear;
  const jerk = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (t: number): number => jerk(rise(t)) * (1 - jerk(fall(t)));
}

/*
 * The free arm of an underarm delivery held out for balance: as the ball arm
 * swings back and through, the other arm reaches out to its side, a little
 * ahead and below the shoulder (the bowler's balance arm), clear of the trunk
 * the delivery turns and inclines, and returns as the delivery recovers. The
 * hand is placed `REACH` of the arm's length out from its shoulder, `DROP` of
 * it down and `AHEAD` of it forward, palm down and the fingers out; it comes in
 * over the windup and leaves over the recovery.
 */
export namespace throwObjectBalance {
  /*
   * How far out the balance hand reaches, a share of the arm's length
   * (provisional).
   */
  export const REACH: number = 0.85;

  /*
   * How far below the shoulder, a share of the arm's length (provisional).
   */
  export const DROP: number = 0.3;

  /*
   * How far ahead of the shoulder, a share of the arm's length (provisional).
   */
  export const AHEAD: number = 0.25;
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry" | "params";
