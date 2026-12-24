import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePhysicalFrame,
  IAutoMoviePhysicalProfile,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * The centre of mass of a posed body, and its velocity.
 *
 * Each segment counts with its share of the mass at its own centre, which moves
 * with the segment and turns about its origin.
 *
 * @param poses A frame of a run, or a pose at rest, whose velocity is zero.
 *
 * @todo Waits for `compiler` to publish this reading and the one of
 *   {@link readJointGaps} in `motion.audit.inspection`, for any profile. Then
 *   both files go.
 */
export function readBodyCentre(
  profile: IAutoMoviePhysicalProfile,
  poses: Readonly<Record<string, IAutoMovieRigidTransform | IAutoMoviePhysicalFrame["bodies"][string][string]>>,
): readBodyCentre.IMotion {
  const { add, cross, scale } = AutoMovieGeometryVector3;
  let position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const { bone, centerOfMass, mass } of profile.segments) {
    const pose = poses[bone];
    if (pose === undefined) throw new Error(`The pose has no ${bone}`);
    const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      pose.rotation,
      centerOfMass,
    );
    const share: number = mass / profile.mass;
    position = add(position, scale(add(pose.position, arm), share));
    if ("velocity" in pose)
      velocity =
        add(velocity, scale(add(pose.velocity, cross(pose.angularVelocity, arm)), share));
  }
  return { position, velocity };
}

/** The result of {@link readBodyCentre}. */
export namespace readBodyCentre {
  /** Where the centre of mass is and how it moves. */
  export interface IMotion {
    /** World metres. */
    readonly position: IAutoMovieVector3;

    /** World metres per second. */
    readonly velocity: IAutoMovieVector3;
  }
}
