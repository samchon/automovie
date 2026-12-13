import type {
  AutoMovieHumanSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * Mirror a right-handed rifle butt pose across the sagittal plane (`X = 0` in
 * the aimed shoulder frame) for a left-handed shooter.
 *
 * Reflecting across the YZ plane negates lateral `x` and flips yaw/roll
 * (`q.y`, `q.z`) while keeping pitch about `+X` (`q.x`, `q.w`) unchanged.
 *
 * @param pose The right-handed pose in the aimed shoulder frame.
 * @param hand The shooting hand.
 * @returns The pose for the requested shooting side.
 */
export function mirrorRiflePose(
  pose: IAutoMovieRigidTransform,
  hand: AutoMovieHumanSide,
): IAutoMovieRigidTransform {
  if (hand === "right") return pose;
  return {
    position: { x: -pose.position.x, y: pose.position.y, z: pose.position.z },
    rotation: {
      x: pose.rotation.x,
      y: -pose.rotation.y,
      z: -pose.rotation.z,
      w: pose.rotation.w,
    },
  };
}
