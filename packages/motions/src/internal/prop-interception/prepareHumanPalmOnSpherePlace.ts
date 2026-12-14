import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPalmOnSphereAxes } from "./IHumanPalmOnSphereAxes";
import type { IHumanPalmOnSpherePlace } from "./IHumanPalmOnSpherePlace";
import { defaults } from "./prepare-human-palm-on-sphere-place/defaults";

/**
 * The place moved round the sphere by two turns of its contact direction.
 * Parameter radius: The sphere's radius, metres.
 * Parameter named: The turns' axes a law names; across and along the
 * fingers when absent.
 * Returns: The reader of the place, its point on the sphere, its facing the
 * sphere's inward normal there, and its fingers carried by the same turn, from
 * the law's preferred place and the first and the second turn, degrees.
 */
export function prepareHumanPalmOnSpherePlace(
  radius: number,
  named?: IHumanPalmOnSphereAxes,
): (
  at: IHumanPalmOnSpherePlace,
  first: number,
  second: number,
) => IHumanPalmOnSpherePlace {
  return (
    at: IHumanPalmOnSpherePlace,
    first: number,
    second: number,
  ): IHumanPalmOnSpherePlace => {
    if (first === 0 && second === 0) return at;
    const facing: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      at.facing,
    );
    const centre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      at.point,
      AutoMovieCoreVector3.scale(facing, radius),
    );
    const outward: IAutoMovieVector3 = AutoMovieCoreVector3.scale(facing, -1);
    const turns: IHumanPalmOnSphereAxes = named ?? defaults(outward, at.forward);
    const turn: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      AutoMovieCoreQuaternion.prepareAxisAngle(turns.second)(second),
      AutoMovieCoreQuaternion.prepareAxisAngle(turns.first)(first),
    );
    const direction: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      turn,
      outward,
    );
    return {
      point: AutoMovieCoreVector3.add(
        centre,
        AutoMovieCoreVector3.scale(direction, radius),
      ),
      facing: AutoMovieCoreVector3.scale(direction, -1),
      forward: AutoMovieCoreQuaternion.rotateVector(turn, at.forward),
    };
  };
}
