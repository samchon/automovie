import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { HumanReachTrajectoryRead } from "../../compose/internal/HumanReachTrajectoryRead";

/*
 * A reach's end-joint path, with its entry attitude when the goal leaves the
 * attitude free.
 */
export function prepareHumanReachPath(
  read: HumanReachTrajectoryRead,
  beneath: (t: number) => IAutoMovieMotionHumanPosture,
  rotation: IAutoMovieQuaternion,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    const goal: IAutoMovieHumanLimbGoal = read(beneath(t), t);
    return { position: goal.point, rotation: goal.rotation ?? rotation };
  };
}
