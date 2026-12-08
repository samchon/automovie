import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBend,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../authoring/AutoMovieMotionHumanBend";
import { AutoMovieMotionHumanDominance } from "../../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanReach } from "../../authoring/AutoMovieMotionHumanReach";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { prepareHumanReachTrajectoryArm } from "../reach-placement/prepareHumanReachTrajectoryArm";
import { prepareHumanFrame } from "../reference-frames/prepareHumanFrame";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { sided } from "./sided";

/**
 * The hand less strained by a goal: each hand's elbow placed where it strains
 * least for the goal's wrist (`AutoMovieMotionHumanBend.solve`), and the hand
 * of the lesser strain chosen. Where neither hand reaches, the one with the
 * larger slack (`prepareMeasure`); on an exact tie, the hand on the target's side of
 * the body's heading, and the performer's dominant hand for a target on its
 * midline.
 */
export function reachSide(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.ISide,
): AutoMovieHumanSide {
  const time: number = props.time ?? 0;
  const posture: IAutoMovieMotionHumanPosture = context.entry.posture;
  const trunk: IAutoMovieMotionHumanBend.ITrunk = prepareHumanBendTrunk(
    context.body,
  )(posture);
  function goalOf(side: AutoMovieHumanSide): IAutoMovieMotionHumanEffectorGoal {
    const goal: IAutoMovieMotionHumanEffectorGoal = sided(props.goal, side);
    return side === "left" && props.leftTarget !== undefined
      ? { ...goal, target: props.leftTarget }
      : goal;
  }
  function strain(side: AutoMovieHumanSide): number {
    const goal: IAutoMovieHumanLimbGoal = prepareHumanReachTrajectoryArm(
      context,
      {
        side,
        goal: goalOf(side),
        shape: "relaxed",
        opening: time,
        contact: time,
        back: 0,
        uses: [],
        variations: [],
      },
    )(posture, time);
    const moment: Pick<
      IAutoMovieMotionHumanBend.ISolve,
      "posture" | "trunk" | "point" | "rotation"
    > = {
      posture,
      trunk,
      point: goal.point,
      ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
    };
    try {
      const fixed = { body: context.body, side };
      return AutoMovieMotionHumanBend.prepareStrain(fixed)(
        moment,
        AutoMovieMotionHumanBend.prepareSolve(fixed)(moment),
      );
    } catch {
      return Infinity;
    }
  }
  const left: number = strain("left");
  const right: number = strain("right");
  if (left < right) return "left";
  if (right < left) return "right";
  if (left === Infinity) {
    const target: IAutoMovieMotionFrameTarget = props.goal.target;
    const leftSlack: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "leftArm",
      side: "left",
      target: props.leftTarget ?? target,
    })(time).slack;
    const rightSlack: number = AutoMovieMotionHumanReach.prepareMeasure(context, {
      limb: "rightArm",
      side: "right",
      target,
    })(time).slack;
    if (leftSlack !== rightSlack)
      return leftSlack > rightSlack ? "left" : "right";
  }
  // The body's left is its heading's +X in the floor frame. A target on the
  // midline, the tie a symmetric body gives, goes to the dominant hand, which
  // people reach midline targets with (Bryden, Pryde and Roy 2000).
  const point: IAutoMovieVector3 = prepareHumanFrame(
    context,
    props.goal.target,
  )().at(time).position;
  const x: number = prepareHumanFrameLocal({
    origin: posture.root,
    yaw: posture.yaw,
  })(point).x;
  return x > 0
    ? "left"
    : x < 0
      ? "right"
      : AutoMovieMotionHumanDominance.hand(context);
}
