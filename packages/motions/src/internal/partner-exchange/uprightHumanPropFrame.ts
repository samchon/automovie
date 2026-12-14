import {
  AutoMovieCoreMath,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { UP } from "../reference-frames/UP";

/** Keep a prop's origin and align its local up with world up. */
export function uprightHumanPropFrame(
  world: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const correction: IAutoMovieQuaternion = AutoMovieCoreMath.rotationBetween(
    AutoMovieCoreQuaternion.rotateVector(world.rotation, UP),
    UP,
  );
  return {
    position: world.position,
    rotation: AutoMovieCoreQuaternion.normalize(
      AutoMovieCoreQuaternion.multiply(correction, world.rotation),
    ),
  };
}
