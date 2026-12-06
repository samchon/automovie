import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { UP } from "../reference-frames/UP";

/** Keep a prop's origin and align its local up with world up. */
export function uprightHumanPropFrame(
  world: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const correction: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineQuaternion.rotateVector(world.rotation, UP),
    UP,
  );
  return {
    position: world.position,
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(correction, world.rotation),
    ),
  };
}
