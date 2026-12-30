import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieVector3 } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";

/**
 * Metres per second of a part just before or just after a second, measured along the played path.
 *
 * It does not read the rates that the motion reports, so it can check them.
 */
export function velocityAt(
  played: Pick<IPlayedActs, "frame">,
  body: string,
  part: string | null,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieVector3 {
  const dt: number = side === "left" ? -1e-6 : 1e-6;
  const here = played.frame(body, part, second, side).position;
  const near = played.frame(body, part, second + dt, side).position;
  return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(near, here), 1 / dt);
}
