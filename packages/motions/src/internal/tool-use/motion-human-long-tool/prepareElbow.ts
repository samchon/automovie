import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The trailing elbow's hint: below the middle of the arm, out toward its own
 * side.
 */
export function prepareElbow(
  shoulder: IAutoMovieVector3,
  leadward: IAutoMovieVector3,
): (grip: IAutoMovieVector3) => IAutoMovieVector3 {
  const out: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(leadward, -0.15),
    { x: 0, y: -0.15, z: 0 },
  );
  return (grip: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      {
        x: grip.x + (shoulder.x - grip.x) * 0.5,
        y: grip.y + (shoulder.y - grip.y) * 0.5,
        z: grip.z + (shoulder.z - grip.z) * 0.5,
      },
      out,
    );
}
