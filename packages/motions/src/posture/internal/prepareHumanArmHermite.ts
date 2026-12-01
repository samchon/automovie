import type { IHumanMinimumJerkSplineDerivatives } from "./IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineQuintic } from "./humanMinimumJerkSplineQuintic";
import { humanMinimumJerkSplineDerivatives } from "./humanMinimumJerkSplineDerivatives";
import type { IHumanArmKnotReading } from "./IHumanArmKnotReading";

/*
 * Bind a solved trajectory's waypoint seconds and coordinate rows: the
 * waypoints' velocities and accelerations on the minimum-jerk path are solved
 * once. A sample receives fresh coordinates and the preceding knot index, which
 * also identifies the shoulder chart used by playback. Endpoint rows stay held
 * outside the span. Read-only inputs remain unchanged until the prepared reader
 * is released.
 */
export function prepareHumanArmHermite(
  times: readonly number[],
  x: readonly (readonly number[])[],
): (seconds: number) => IHumanArmKnotReading {
  const n: number = times.length;
  const solved: IHumanMinimumJerkSplineDerivatives =
    humanMinimumJerkSplineDerivatives(times, x);
  return (seconds: number): IHumanArmKnotReading => {
    if (seconds <= times[0]!) return { knot: 0, coordinates: [...x[0]!] };
    if (seconds >= times[n - 1]!)
      return { knot: n - 1, coordinates: [...x[n - 1]!] };
    const i: number = knot(times, seconds);
    const h: number = times[i + 1]! - times[i]!;
    return {
      knot: i,
      coordinates: humanMinimumJerkSplineQuintic(
        x[i]!,
        x[i + 1]!,
        solved.velocities[i]!,
        solved.velocities[i + 1]!,
        solved.accelerations[i]!,
        solved.accelerations[i + 1]!,
        h,
        (seconds - times[i]!) / h,
      ),
    };
  };
}


/*
 * The last knot at or before this second, starting at zero before the span.
 */
function knot(times: readonly number[], seconds: number): number {
  let low: number = 0;
  let high: number = times.length - 1;
  while (low < high) {
    const middle: number = (low + high + 1) >> 1;
    if (times[middle]! <= seconds) low = middle;
    else high = middle - 1;
  }
  return low;
}
