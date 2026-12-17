import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetFromWrist } from "../../arm-placement/prepareHumanArmTargetFromWrist";
import { preparePlaceHumanHandSurface } from "../../hand-placement/preparePlaceHumanHandSurface";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { locateHumanFrameFailure } from "../../reference-frames/locateHumanFrameFailure";
import type { HumanReachEffectorFrame } from "../HumanReachEffectorFrame";
import type { HumanReachTrajectoryRead } from "../HumanReachTrajectoryRead";
import type { IHumanReachTrajectoryGoal } from "../IHumanReachTrajectoryGoal";
import { prepareFreeHumanReach } from "../prepareFreeHumanReach";
import { prepareHumanReachGoalSample } from "../prepareHumanReachGoalSample";
import { prepareHint } from "./prepareHint";
import { rested } from "./rested";

/**
 * An arm's limb goal from its hand target: the wrist placed for the surface,
 * the elbow by its rule (the least strain where the law names none; a level
 * upper arm or forearm placed by the bend law for the goal's wrist), and the
 * goal's freedom.
 */
export function prepareArmGoal(
  context: IAutoMovieMotionHumanActionContext,
  props: IHumanReachTrajectoryGoal,
  frame: HumanReachEffectorFrame,
  offset: IAutoMovieVector3,
  turn: (at: IAutoMovieRigidTransform) => IAutoMovieQuaternion,
): HumanReachTrajectoryRead {
  const place: ReturnType<typeof preparePlaceHumanHandSurface> = preparePlaceHumanHandSurface(
    offset,
  );
  const goalOf: ReturnType<typeof prepareHumanArmTargetFromWrist> = prepareHumanArmTargetFromWrist(
    offset,
  );
  const fixed: IAutoMovieMotionHumanHand.IWrist | undefined = frame.fixed === undefined
    ? undefined
    : place(frame.fixed.position, turn(frame.fixed));
  function wrist(
    at: IAutoMovieRigidTransform,
  ): IAutoMovieMotionHumanHand.IWrist {
    // Goal assembly borrows both records. Keep the prepared wrist private.
    return fixed === undefined
      ? place(at.position, turn(at))
      : { point: { ...fixed.point }, rotation: { ...fixed.rotation } };
  }
  const own: ReturnType<typeof rested> = rested(context, props);
  const free: ReturnType<typeof prepareFreeHumanReach> = prepareFreeHumanReach(
    context,
    props,
  );
  const rule: IAutoMovieMotionHumanReach.IElbow["type"] | undefined = props.bend?.type;
  if (rule === "level" || rule === "forearmLevel") {
    const bend: ReturnType<typeof AutoMovieMotionHumanBend.prepareLevel> = (
      rule === "level"
        ? AutoMovieMotionHumanBend.prepareLevel
        : AutoMovieMotionHumanBend.prepareForearmLevel
    )({ body: context.body, side: props.side });
    // A level elbow is completely specified by its rule and the wrist.
    // No hanging elbow or pole contributes to this branch.
    return prepareHumanReachGoalSample(frame, (): undefined => undefined, props.trace, (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      at: IAutoMovieRigidTransform,
    ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => {
      const hand: IAutoMovieMotionHumanHand.IWrist = wrist(at);
      const placed: ReturnType<typeof bend> = bend({ posture, point: hand.point, rotation: hand.rotation });
      if (!placed.success)
        return locateHumanFrameFailure(placed, context.subject, context.offset + t);
      const freedom: ReturnType<typeof free> = free(t, at.position, hand.rotation);
      if (!freedom.success) return withContactWarnings(freedom, placed);
      return withContactWarnings({
        ...freedom,
        value: { ...goalOf(hand, placed.value), elbow: "placed", ...own, ...freedom.value },
      }, placed);
    });
  }
  const elbow: Pick<IAutoMovieHumanLimbGoal, "elbow"> =
    rule === undefined || rule === "strain" ? { elbow: "strain" } : {};
  return prepareHumanReachGoalSample(frame, prepareHint(context, props), props.trace, (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
    at: IAutoMovieRigidTransform,
    pole: IAutoMovieVector3,
  ): IAutoMovieResult<IAutoMovieHumanLimbGoal, IAutoMovieMotionError, null> => {
    const hand: IAutoMovieMotionHumanHand.IWrist = wrist(at);
    const freedom: ReturnType<typeof free> = free(t, at.position, hand.rotation);
    if (!freedom.success) return freedom;
    return {
      ...freedom,
      value: { ...goalOf(hand, pole), ...elbow, ...own, ...freedom.value },
    };
  });
}
