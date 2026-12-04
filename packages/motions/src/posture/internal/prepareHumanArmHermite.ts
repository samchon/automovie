import type { IHumanArmKnotReading } from "../../internal/arm-trajectory/kinematics/IHumanArmKnotReading";
import type { IHumanMinimumJerkSplineDerivatives } from "../../internal/posture-curves/IHumanMinimumJerkSplineDerivatives";
import { humanMinimumJerkSplineDerivatives } from "./humanMinimumJerkSplineDerivatives";
import { prepareHumanLastAtOrBelow } from "./prepareHumanLastAtOrBelow";
import { prepareHumanMinimumJerkSplineQuintic } from "../../internal/posture-curves/prepareHumanMinimumJerkSplineQuintic";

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
): (t: number) => IHumanArmKnotReading {
  const n: number = times.length;
  const start: number = times[0]!;
  const end: number = times[n - 1]!;
  const solved: readonly IHumanMinimumJerkSplineDerivatives[] =
    humanMinimumJerkSplineDerivatives(times, x);
  const knot = prepareHumanLastAtOrBelow(times, n - 1);
  const segments = times.slice(1).map((time: number, i: number) => {
    const h: number = time - times[i]!;
    return {
      h,
      read: prepareHumanMinimumJerkSplineQuintic(
        x[i]!,
        x[i + 1]!,
        solved[i]!.velocity,
        solved[i + 1]!.velocity,
        solved[i]!.acceleration,
        solved[i + 1]!.acceleration,
        h,
      ),
    };
  });
  return (t: number): IHumanArmKnotReading => {
    if (t <= start) return { knot: 0, coordinates: [...x[0]!] };
    if (t >= end) return { knot: n - 1, coordinates: [...x[n - 1]!] };
    const i: number = knot(t);
    const { h, read } = segments[i]!;
    return { knot: i, coordinates: read((t - times[i]!) / h) };
  };
}
