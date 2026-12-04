import type { IAutoMovieMotionHumanTether } from "@automovie/interface";
import { refuseHumanTether as refuse } from "../../perform/internal/refuseHumanTether";

/** Bind the available line length as a function of its driver's travel. */
export function prepareHumanTetherLength({ id, length }: IAutoMovieMotionHumanTether): (paid: number) => number {
  const per: number = length.kind === "free" ? 0 : length.per;
  return (paid: number): number => {
    if (length.metres <= 0)
      throw refuse(
        "tether",
        length.metres,
        `the line ${id} has no line out`,
      );
    return Math.max(0, length.metres - per * paid);
  };
}
