import type { IAutoMovieMotionHumanTether } from "@automovie/interface";

import { refuseHumanTether as refuse } from "./refuseHumanTether";

/**
 * Bind the available line length as a function of its driver's travel.
 *
 * A line with no line out is refused here, in preparation, before any read.
 */
export function prepareHumanTetherLength({ id, length }: IAutoMovieMotionHumanTether): (paid: number) => number {
  if (length.metres <= 0)
    throw refuse(
      "tether",
      length.metres,
      `the line ${id} has no line out`,
    );
  const per: number = length.kind === "free" ? 0 : length.per;
  return (paid: number): number => Math.max(0, length.metres - per * paid);
}
