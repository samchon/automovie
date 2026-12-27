import type {
  IAutoMovieNumberSum,
  IAutoMovieStagingRotation,
} from "@automovie/interface";

import { LEVEL } from "./LEVEL";
import { sum } from "./sum";

/** A trunk or hull turns about local Y, then tips its nose up, then rolls. */
export function leaning({
  pitch = 0,
  yaw = 0,
  roll = 0,
}: leaning.IAngles<number | IAutoMovieNumberSum>): IAutoMovieStagingRotation {
  const turns: IAutoMovieStagingRotation.ITurn[] = [];
  if (yaw !== 0) turns.push({ axis: "y", degrees: yaw });
  if (pitch !== 0)
    turns.push({ axis: "x", degrees: sum({ value: pitch, factor: -1 }) });
  if (roll !== 0) turns.push({ axis: "z", degrees: roll });
  return turns.length ? { ...LEVEL, turns } : LEVEL;
}
export namespace leaning {
  /** Degrees: nose up, to the left, and over to the right side. */
  export interface IAngles<
    Angle extends number | IAutoMovieNumberSum = number,
  > {
    readonly pitch?: number;
    readonly yaw?: Angle;
    readonly roll?: Angle;
  }
}
