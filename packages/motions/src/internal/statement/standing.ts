import type { IAutoMovieMotionStance } from "../../primitives/act/IAutoMovieMotionStance";

/** The stance of a part of an act, whose bearings the whole act states. */
export function standing(stance: IAutoMovieMotionStance | null): IAutoMovieMotionStance | null {
  return stance === null ? null : { ...stance, bearings: [] };
}
