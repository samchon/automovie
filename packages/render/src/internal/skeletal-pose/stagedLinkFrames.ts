import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { AutoMovieKinematicsTreeSweep } from "@automovie/kinematics";

/**
 * Place the links of a rig in the axes of its model, whose root stands where the
 * model draws it at rest. Equal values give equal bits, wherever the body is in the
 * world.
 *
 * @param values One for each coordinate. Absent, the rest.
 * @returns Seven numbers for each link: place, then unit quaternion.
 */
export function stagedLinkFrames(
  rig: IAutoMovieResolvedRig,
  root: IAutoMovieRigidTransform,
  values: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }): number => rest,
  ),
): Float64Array {
  const swept: ReturnType<typeof AutoMovieKinematicsTreeSweep.sweep> =
    AutoMovieKinematicsTreeSweep.sweep({
      rig,
      want: {},
      pose: { body: 0, root, values, velocity: null, rates: null },
    });
  if (!swept.success)
    throw new Error(swept.errors[0]!.reason, { cause: swept.errors });
  return swept.value.frames;
}
