import { AutoMovieEngineQuaternion } from "@automovie/engine";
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
    typeof AutoMovieEngineQuaternion.prepareAxisAngle
  > = AutoMovieEngineQuaternion.prepareAxisAngle(along);
  const tiltAbout: ReturnType<
    typeof AutoMovieEngineQuaternion.prepareAxisAngle
  > = AutoMovieEngineQuaternion.prepareAxisAngle(aside);
  return (tilt: number, around: number): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(
      turnAbout(around),
      AutoMovieEngineQuaternion.rotateVector(tiltAbout(tilt), along),
    );
}
