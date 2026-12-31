import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { IPlayedActs } from "./IPlayedActs";

/**
 * Degrees or metres per second of a joint just before or just after a second, measured along the played course.
 *
 * It does not read the rates that the motion reports, so it can check them.
 */
export function rateAt(
  played: Pick<IPlayedActs, "value">,
  body: string,
  joint: string,
  second: number,
  side: AutoMovieCompilerSide = "right",
): number {
  const dt: number = side === "left" ? -1e-6 : 1e-6;
  const read = (at: number): number => played.value(body, joint, at, undefined, side);
  return (read(second + dt) - read(second)) / dt;
}
