import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { prepareAlignHumanHandSurface } from "../../posture/internal/prepareAlignHumanHandSurface";

/**
 * Aim the rest toe axis (+Z) and instep normal (+Y) along nonparallel world
 * directions.
 */
export function prepareStrikingFootRotation(): (
  toes: IAutoMovieVector3,
  instep: IAutoMovieVector3,
) => IAutoMovieQuaternion {
  const align: ReturnType<typeof prepareAlignHumanHandSurface> =
    prepareAlignHumanHandSurface({
      normal: { x: 0, y: 0, z: 1 },
      forward: { x: 0, y: 1, z: 0 },
    });
  return (
    toes: IAutoMovieVector3,
    instep: IAutoMovieVector3,
  ): IAutoMovieQuaternion => align({ normal: toes, forward: instep });
}
