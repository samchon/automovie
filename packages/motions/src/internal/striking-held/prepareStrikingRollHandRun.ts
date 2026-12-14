import { AutoMovieCoreQuaternion } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Tilt about the perpendicular, then turn about the tool axis. Both angles are
 * in degrees.
 */
export function prepareStrikingRollHandRun(
  along: IAutoMovieVector3,
  aside: IAutoMovieVector3,
): (tilt: number, around: number) => IAutoMovieVector3 {
  const turnAbout: ReturnType<
    typeof AutoMovieCoreQuaternion.prepareAxisAngle
  > = AutoMovieCoreQuaternion.prepareAxisAngle(along);
  const tiltAbout: ReturnType<
    typeof AutoMovieCoreQuaternion.prepareAxisAngle
  > = AutoMovieCoreQuaternion.prepareAxisAngle(aside);
  return (tilt: number, around: number): IAutoMovieVector3 =>
    AutoMovieCoreQuaternion.rotateVector(
      turnAbout(around),
      AutoMovieCoreQuaternion.rotateVector(tiltAbout(tilt), along),
    );
}
