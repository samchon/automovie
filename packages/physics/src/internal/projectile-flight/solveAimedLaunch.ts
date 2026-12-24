import type { IAutoMovieVector3 } from "@automovie/interface";

import { solveAimedFlight } from "./solveAimedFlight";

/** The launch velocity of `solveAimedFlight`, metres per second in the world. */
export function solveAimedLaunch(
  ...props: Parameters<typeof solveAimedFlight>
): IAutoMovieVector3 | null {
  return solveAimedFlight(...props)?.velocity ?? null;
}
