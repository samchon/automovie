import type { IAutoMovieMotionHumanSustainedForce, IAutoMovieVector3 } from "@automovie/interface";

/**
 * What two deliveries are compared by: each force's subject, site and window,
 * and its value at the window's start, middle and end.
 */
export function signature(
  forces: readonly IAutoMovieMotionHumanSustainedForce[],
): string {
  return JSON.stringify(
    forces.map((f: IAutoMovieMotionHumanSustainedForce) => {
      const { force } = f;
      return [
        f.subject,
        f.at,
        f.start,
        f.end,
        // The last second of the window is read at its own end.
        force.type === "rule"
          ? [f.start, (f.start + f.end) / 2, f.end].map(
              (t: number): IAutoMovieVector3 => force.read(t),
            )
          : [force.value, force.value, force.value],
      ];
    }),
  );
}
