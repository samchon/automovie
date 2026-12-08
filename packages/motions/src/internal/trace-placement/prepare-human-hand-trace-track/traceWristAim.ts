import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ITraceWrist } from "./ITraceWrist";

/** Re-aim a key from its own nominal wrist, measuring the laid hand point. */
export function traceWristAim(
  from: IAutoMovieVector3,
  target: IAutoMovieVector3,
  tolerance: number,
  aim: (point: IAutoMovieVector3) => IAutoMovieVector3,
): ITraceWrist {
  let point: IAutoMovieVector3 = from;
  let closest: IAutoMovieVector3 = from;
  let gap: number = Infinity;
  // Same pass budget as the generic contact re-aim in fitHumanLimbContact.
  for (let pass: number = 0; pass < 16; ++pass) {
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      aim(point),
    );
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
    const shown: IAutoMovieVector3 = aim(point);
    const error: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      shown,
    );
    const step: number = 8 * tolerance;
    const x: IAutoMovieVector3 = aimDerivative("x");
    const y: IAutoMovieVector3 = aimDerivative("y");
    const z: IAutoMovieVector3 = aimDerivative("z");
    const yz: IAutoMovieVector3 = AutoMovieEngineVector3.cross(y, z);
    const determinant: number = AutoMovieEngineVector3.dot(x, yz);
    if (Math.abs(determinant) < Math.sqrt(Number.EPSILON)) break;
    const update: IAutoMovieVector3 = {
      x: AutoMovieEngineVector3.dot(error, yz) / determinant,
      y: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(z, x)) / determinant,
      z: AutoMovieEngineVector3.dot(error, AutoMovieEngineVector3.cross(x, y)) / determinant,
    };
    const next: IAutoMovieVector3 = AutoMovieEngineVector3.add(point, update);
    const miss: number = AutoMovieEngineVector3.distance(aim(next), target);
    if (miss >= gap) break;
    point = next;
    gap = miss;

    function aimDerivative(axis: keyof IAutoMovieVector3): IAutoMovieVector3 {
      const moved: IAutoMovieVector3 = aim({
        ...point,
        [axis]: point[axis] + step,
      });
      return AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.subtract(moved, shown),
        1 / step,
      );
    }
  }
  return { position: point, gap };
}
