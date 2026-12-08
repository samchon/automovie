import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareHumanArmTargetGoal } from "../../arm-targeting/prepareHumanArmTargetGoal";
import type { IHumanReachTrajectoryGoal } from "../IHumanReachTrajectoryGoal";
import { prepareFreeHumanReach } from "../prepareFreeHumanReach";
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
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
) => IAutoMovieHumanLimbGoal {
  const goalOf: ReturnType<typeof prepareHumanArmTargetGoal> =
    prepareHumanArmTargetGoal(context.body, props.side);
  const own: { restsOwn?: IAutoMovieHumanLimbGoal.OwnRests } = rested(
    context,
    props,
  );
  const free = prepareFreeHumanReach(context, props);
  const rule: IAutoMovieMotionHumanReach.IElbow["type"] | undefined =
    props.bend?.type;
  if (rule === "level" || rule === "forearmLevel") {
    const bend: ReturnType<typeof AutoMovieMotionHumanBend.prepareLevel> = (
      rule === "level"
        ? AutoMovieMotionHumanBend.prepareLevel
        : AutoMovieMotionHumanBend.prepareForearmLevel
    )({ body: context.body, side: props.side });
    return (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
      target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
    ): IAutoMovieHumanLimbGoal => {
      const goal: IAutoMovieHumanLimbGoal = goalOf(target);
      return {
        ...goal,
        bend: bend({
          posture,
          point: goal.point,
          ...(goal.rotation === undefined ? {} : { rotation: goal.rotation }),
        }),
        elbow: "placed",
        ...own,
        ...free(t, target.point, target.rotation),
      };
    };
  }
  const elbow: Pick<IAutoMovieHumanLimbGoal, "elbow"> =
    rule === undefined || rule === "strain" ? { elbow: "strain" } : {};
  return (
    _posture: IAutoMovieMotionHumanPosture,
    t: number,
    target: Omit<IAutoMovieMotionHumanArmTarget.ITarget, "curl">,
  ): IAutoMovieHumanLimbGoal => ({
    ...goalOf(target),
    ...elbow,
    ...own,
    ...free(t, target.point, target.rotation),
  });
}
