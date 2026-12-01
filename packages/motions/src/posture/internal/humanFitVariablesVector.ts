import type { IAutoMovieMotionHumanJacobian, IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A posture's variables.
 * Parameter variables: The variables.
 * Parameter posture: The posture, written by its joint angles alone.
 * Returns: Each variable's value, in its own unit.
 */
export function humanFitVariablesVector(
  variables: readonly IAutoMovieMotionHumanJacobian.IVariable[],
  posture: IAutoMovieMotionHumanPosture,
): Float64Array {
  return Float64Array.from(
    variables,
    (v: IAutoMovieMotionHumanJacobian.IVariable): number =>
      v.kind === "place"
        ? posture.root[v.axis]
        : v.kind === "heading"
          ? posture[v.axis]
          : (posture.joints[v.bone]?.[v.axis] ?? 0),
  );
}
