import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { resolveCenterOfMassFrequency } from "./resolveCenterOfMassFrequency";

const STANDARD_GRAVITY = AutoMovieGeometryGravity.STANDARD;
const scale = AutoMovieGeometryVector3.scale;

export function prepareResolveCenterOfMassExtrapolate(
  length: number,
  gravity: number = STANDARD_GRAVITY,
): (com: IAutoMovieVector3, velocity: IAutoMovieVector3) => IAutoMovieVector3 {
  const factor: number =
    1 /
    resolveCenterOfMassFrequency(
      length,
      gravity,
    );
  return (
    com: IAutoMovieVector3,
    velocity: IAutoMovieVector3,
  ): IAutoMovieVector3 => {
    const offset: IAutoMovieVector3 = scale(velocity, factor);
    offset.x = com.x + offset.x;
    offset.y = com.y + offset.y;
    offset.z = com.z + offset.z;
    return offset;
  };
}
