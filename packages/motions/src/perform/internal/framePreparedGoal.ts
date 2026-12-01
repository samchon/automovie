import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/*
 * A limb goal's frame: its point and rotation, the world's axes when it states
 * no rotation.
 */
export function framePreparedGoal(
  goal: IAutoMovieHumanLimbGoal,
): IAutoMovieRigidTransform {
  return {
    position: goal.point,
    rotation: goal.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
  };
}
