import type {
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The force's value at film second `t`. */
export function valueAt(
  { force }: IAutoMovieMotionHumanSustainedForce,
  t: number,
): IAutoMovieVector3 {
  return force.type === "rule" ? force.read(t) : force.value;
}
