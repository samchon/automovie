import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { FLUID_SPRAY_JITTER_X } from "./FLUID_SPRAY_JITTER_X";
import { FLUID_SPRAY_JITTER_Y } from "./FLUID_SPRAY_JITTER_Y";
import { FLUID_SPRAY_JITTER_Z } from "./FLUID_SPRAY_JITTER_Z";

const seededValue = AutoMovieGeometryMath.seededValue;

/** Add seeded jitter to the prepared axis, then normalize the launch direction. */
export function jitterFluidSprayDirection(
  axis: IAutoMovieVector3,
  seed: number,
  spread: number,
  index: number,
): IAutoMovieVector3 {
  const x: number =
    axis.x +
    spread * (2 * seededValue(seed, index, FLUID_SPRAY_JITTER_X) - 1);
  const y: number =
    axis.y +
    spread * (2 * seededValue(seed, index, FLUID_SPRAY_JITTER_Y) - 1);
  const z: number =
    axis.z +
    spread * (2 * seededValue(seed, index, FLUID_SPRAY_JITTER_Z) - 1);
  const length: number = Math.sqrt(x * x + y * y + z * z);
  return { x: x / length, y: y / length, z: z / length };
}
