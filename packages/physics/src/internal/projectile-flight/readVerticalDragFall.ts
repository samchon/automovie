import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IVerticalDragFallResult } from "./IVerticalDragFallResult";

/**
 * Evaluate exact 1-D vertical quadratic-drag position and velocity at `time`
 * seconds after launch from `origin` with launch velocity `launch`.
 */
export function readVerticalDragFall(
  origin: IAutoMovieVector3,
  launch: IAutoMovieVector3,
  drag: IVerticalDragFallResult["drag"],
  time: number,
  gravity: number = Gravity.STANDARD,
): IAutoMovieProjectileState {
  const { terminal, coefficient, ascent, rise } = drag;
  const rate: number = gravity / terminal;
  let height: number;
  let speed: number;
  if (time < ascent) {
    const phase: number = time * rate;
    const initial: number = launch.y / terminal;
    const sine: number = Math.sin(phase);
    const halfSin: number = Math.sin(phase / 2);
    // Integrate forward from launch instead of subtracting two apex heights.
    height = Math.log1p(initial * sine - 2 * halfSin * halfSin) / coefficient;
    speed =
      time <= ascent / 2
        ? -terminal *
          ((initial * Math.cos(phase) - sine) /
            (Math.cos(phase) + initial * sine))
        : -terminal * Math.tan((ascent - time) * rate);
  } else {
    const u: number = (time - ascent) * rate;
    const initial: number = Math.max(0, -launch.y) / terminal;
    // Factor out exp(u) so a long fall never overflows cosh.
    const lost: number = -Math.expm1(-2 * u);
    const tangent: number = Math.tanh(u);
    const halfSinh: number = Math.sinh(u / 2);
    height =
      rise -
      (u < 1
        ? Math.log1p(2 * halfSinh * halfSinh + initial * Math.sinh(u))
        : u + Math.log1p((initial - 1) * (lost / 2))) /
        coefficient;
    speed = terminal * ((initial + tangent) / (1 + initial * tangent));
  }
  return {
    position: { x: origin.x, y: origin.y + height, z: origin.z },
    velocity: { x: launch.x, y: -speed, z: launch.z },
  };
}
