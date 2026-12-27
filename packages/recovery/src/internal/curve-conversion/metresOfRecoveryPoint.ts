import type {
  AutoMovieVector3Tuple,
  IAutoMovieVector3,
} from "@automovie/interface";

import { METRES_PER_MILLIMETRE } from "../units/METRES_PER_MILLIMETRE";

/** A control of a surface in metres from an observed point in millimetres. */
export function metresOfRecoveryPoint(
  pointMm: Readonly<AutoMovieVector3Tuple>,
): IAutoMovieVector3 {
  return {
    x: pointMm[0] * METRES_PER_MILLIMETRE,
    y: pointMm[1] * METRES_PER_MILLIMETRE,
    z: pointMm[2] * METRES_PER_MILLIMETRE,
  };
}
