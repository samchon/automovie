import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionTarget,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { humanArmAnglesAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { humanArmCarryCarried } from "../../compose/internal/humanArmCarryCarried";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { humanTouchEffectorGoal } from "../../compose/internal/humanTouchEffectorGoal";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { humanFramePoint } from "../../posture/internal/humanFramePoint";
import { humanFrameTurn } from "../../posture/internal/humanFrameTurn";

/*
 * The other arm brought up for a hand to touch a region on it: its forearm held
 * across the front of the waist, the wrist on the body's midline half way from
 * the hips to the shoulders and a forearm's length ahead of the hips, the palm
 * down and the fingers toward the touching hand, the elbow on the hanging arm's
 * side. Null when the region does not ride the other arm.
 * Parameter context: The action's context.
 * Parameter side: The touching hand.
 * Parameter target: The touch's target.
 * Returns: The presented arm, or null.
 */
export function touchPresented(
  context: Pick<IAutoMovieMotionHumanActionContext, OfContext>,
  side: AutoMovieHumanSide,
  target: IAutoMovieMotionTarget,
): touchPresented.IPresented | null {
  if (target.kind !== "self") return null;
  const body = context.body;
  const other: AutoMovieHumanSide = side === "right" ? "left" : "right";
  const bone = body.surfaces.regions[target.region].bone;
  if (
    bone !== `${other}UpperArm` &&
    bone !== `${other}LowerArm` &&
    bone !== `${other}Hand`
  )
    return null;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const frame: IAutoMovieMotionHumanFrame = {
    origin: entry.root,
    yaw: entry.yaw,
  };
  const hips: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  const shoulder: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex[`${other}UpperArm`]]!;
  const at: IAutoMovieVector3 = humanFramePoint(frame, {
    x: 0,
    y: (hips.y + shoulder.y) / 2,
    z: hips.z + body.measure.forearm,
  });
  // The fingers point toward the touching hand's side: world +X is the
  // body's left at yaw 0.
  const across: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    humanFrameTurn(entry.yaw),
    { x: side === "left" ? 1 : -1, y: 0, z: 0 },
  );
  const goal: IAutoMovieHumanLimbGoal = humanTouchEffectorGoal(
    body,
    other,
    { surface: "palm", shape: "flat" },
    at,
    { x: 0, y: 1, z: 0 },
    across,
    AutoMovieMotionHumanBend.arm(body, entry, other, "hang"),
  );
  return {
    side: other,
    goal,
    bones: poseBones(
      body,
      resolveHumanPosture(body, {
        ...entry,
        limbs: { ...entry.limbs, [`${other}Arm`]: goal },
      }).pose,
    ),
  };
}

/*
 * The other arm brought up so a hand can touch a region on it: the touch law's
 * presentation of a forearm, a wrist or a hand to be scratched, patted or
 * looked at.
 */
export namespace touchPresented {
  /*
   * Carry the presented arm through the touch's entry, hold and return.
   * Parameter body: The touching body.
   * Parameter entry: Its actual entry pose.
   * Parameter shown: The presented arm already planned on that entry.
   * Parameter clock: The touch's phrase clock.
   * Returns: The arm primitive with the original explicit carry span.
   */
  export function carry(
    body: IAutoMovieMotionHumanActionContext["body"],
    entry: IAutoMoviePose,
    shown: IPresented,
    clock: IAutoMovieMotionClock,
  ): IAutoMovieMotionHumanPrimitive {
    return humanArmCarryCarried({
      body,
      side: shown.side,
      from: 0,
      to: clock.duration,
      rest: humanArmAnglesAngles(entry, shown.side),
      goal: (): IAutoMovieHumanLimbGoal => shown.goal,
      weight: prepareMotionClockEnvelope(
        clock,
        ["start", "ready"],
        ["relax", "end"],
      ),
      span: {
        start: clock.at("start"),
        ready: clock.at("ready"),
        relax: clock.at("relax"),
        end: clock.at("end"),
      },
    });
  }

  /*
   * An arm brought up to be touched.
   */
  export interface IPresented {
    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * Its goal, world, on the entry posture.
     */
    goal: IAutoMovieHumanLimbGoal;

    /*
     * The body's bones with that arm at its goal.
     */
    bones: IAutoMovieResolvedBones;
  }
}

/*
 * The alternatives of `OfContext`'s site.
 */
type OfContext = "body" | "entry";
