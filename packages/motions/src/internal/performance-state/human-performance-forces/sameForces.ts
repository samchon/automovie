import type {
  IAutoMovieHumanForceSite,
  IAutoMovieMotionHumanSustainedForce,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Whether two deliveries match force by force: each force's subject, site and
 * window, and its value at the window's start, middle and end.
 */
export function sameForces(
  a: readonly IAutoMovieMotionHumanSustainedForce[],
  b: readonly IAutoMovieMotionHumanSustainedForce[],
): boolean {
  return (
    a.length === b.length &&
    a.every((x: IAutoMovieMotionHumanSustainedForce, i: number): boolean => {
      const y: IAutoMovieMotionHumanSustainedForce = b[i]!;
      if (
        x.subject !== y.subject ||
        x.start !== y.start ||
        x.end !== y.end ||
        !sameSite(x.at, y.at)
      )
        return false;
      // The last second of the window is read at its own end.
      const middle: number = (x.start + x.end) / 2;
      return [x.start, middle, x.end].every((t: number): boolean =>
        sameVector(valueAt(x, t), valueAt(y, t)),
      );
    })
  );
}

/** The force's value at film second `t`. */
function valueAt(
  { force }: IAutoMovieMotionHumanSustainedForce,
  t: number,
): IAutoMovieVector3 {
  return force.type === "rule" ? force.read(t) : force.value;
}

/** Whether two sites name the same region, or the same point on one bone. */
function sameSite(
  a: IAutoMovieHumanForceSite,
  b: IAutoMovieHumanForceSite,
): boolean {
  return a.type === "region"
    ? b.type === "region" && a.region === b.region
    : b.type === "bone" && a.bone === b.bone && sameVector(a.point, b.point);
}

/** Whether two vectors are equal component by component. */
function sameVector(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z;
}
