import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import type { ITraceWrist } from "./ITraceWrist";

/** Re-aim a key from its own nominal wrist, measuring the laid hand point. */
export function traceWristAim(
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
  tolerance: number,
  aim: (point: IAutoMovieVector3) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null>,
): IAutoMovieResult<ITraceWrist, IAutoMovieMotionError, null> {
  let point: IAutoMovieVector3 = from;
  let closest: IAutoMovieVector3 = from;
  let gap: number = Infinity;
  // Same pass budget as the generic contact re-aim in fitHumanLimbContact.
  for (let pass: number = 0; pass < 16; ++pass) {
    const placed: ReturnType<typeof aim> = aim(point);
    if (!placed.success) return placed;
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(target, placed.value);
    const miss: number = AutoMovieEngineVector3.length(error);
    if (miss >= gap) break;
    closest = point;
    gap = miss;
    if (gap <= tolerance) break;
    point = AutoMovieEngineVector3.add(point, error);
  }
  // A projected wrist can rotate the lever as fast as a positional
  // correction moves it. If the unit-gain iteration stalls, use Newton's
  // local derivative of the same laid point. Accept only a decreasing miss.
  point = closest;
  for (let pass: number = 0; pass < 4 && gap > tolerance; ++pass) {
    const placed: ReturnType<typeof aim> = aim(point);
    if (!placed.success) return placed;
    const shown: IAutoMovieVector3 = placed.value;
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      shown,
    );
    const step: number = 8 * tolerance;
    const xDerivative: ReturnType<typeof aimDerivative> = aimDerivative("x");
    if (!xDerivative.success) return xDerivative;
    const x: IAutoMovieVector3 = xDerivative.value;
    const yDerivative: ReturnType<typeof aimDerivative> = aimDerivative("y");
    if (!yDerivative.success) return yDerivative;
    const y: IAutoMovieVector3 = yDerivative.value;
    const zDerivative: ReturnType<typeof aimDerivative> = aimDerivative("z");
    if (!zDerivative.success) return zDerivative;
    const z: IAutoMovieVector3 = zDerivative.value;
    const yz: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
    const determinant: number = AutoMovieEngineVector3.dot(x, yz);
    if (Math.abs(determinant) < Math.sqrt(Number.EPSILON)) break;
    const update: IAutoMovieVector3 = {
      x: AutoMovieEngineVector3.dot(error, yz) / determinant,
      y: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(z, x)) / determinant,
      z: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(x, y)) / determinant,
    };
    const next: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, update);
    const advanced: ReturnType<typeof aim> = aim(next);
    if (!advanced.success) return advanced;
    const miss: number = AutoMovieEngineVector3.distance(advanced.value, target);
    if (miss >= gap) break;
    point = next;
    gap = miss;

    function aimDerivative(axis: keyof IAutoMovieVector3): IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
      const mapped: ReturnType<typeof aim> = aim({
        ...point,
        [axis]: point[axis] + step,
      });
      if (!mapped.success) return mapped;
      const moved: IAutoMovieVector3 = mapped.value;
      return { success: true, value: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(moved, shown),
        1 / step,
      ) };
    }
  }
  return { success: true, value: { position: point, gap } };
}
