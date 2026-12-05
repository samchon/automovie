import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISurfaceGlideClockInput } from "./ISurfaceGlideClockInput";
import type { ISurfaceGlideClock } from "./ISurfaceGlideClock";
import { SURFACE_GLIDE_ACQUIRE } from "./SURFACE_GLIDE_ACQUIRE";
import { SURFACE_GLIDE_BRAKE } from "./SURFACE_GLIDE_BRAKE";
import type { ISurfaceGlideTrajectory } from "./ISurfaceGlideTrajectory";
import type { ISurfaceGlideSample } from "./ISurfaceGlideSample";

/**
 * Admit and prepare the analytic clock before placing either foot.
 */
export function prepareSurfaceGlideClock(params: ISurfaceGlideClockInput): ISurfaceGlideClock {
  const end: number = AutoMovieMotionHumanRefusal.Bound.above(
    "duration",
    params.duration,
    0,
    "s",
  );
  const speed: number = AutoMovieMotionHumanRefusal.Bound.above(
    "speed",
    params.speed,
    0,
    "m/s",
  );
  const acquire: number = end * SURFACE_GLIDE_ACQUIRE;
  const braking: number = params.stop === true ? end * SURFACE_GLIDE_BRAKE : 0;
  const brakeStart: number = end - braking;
  const brakeSpeed: number = speed * braking;
  return {
    end,
    speed,
    acquire,
    braking,
    prepare: (enteredSpeed: number): ISurfaceGlideTrajectory => {
      const gain: number = speed - enteredSpeed;
      return {
        travel: speed * (end - braking / 2) + ((enteredSpeed - speed) * acquire) / 2,
        sample: (t: number): ISurfaceGlideSample => {
          const held: number = Math.min(end, Math.max(0, t));
          const acquired: number = Math.min(1, held / acquire);
          const braked: number =
            braking === 0
              ? 0
              : Math.min(1, Math.max(0, (held - brakeStart) / braking));
          const distance: number =
            enteredSpeed * held +
            gain *
              (acquire * rampIntegral(acquired) + Math.max(0, held - acquire)) -
            brakeSpeed * rampIntegral(braked);
          return { distance, acquired, braked };
        },
      };
    },
  };
}

/**
 * Integral on [0, u] of the cubic speed ramp with zero endpoint slopes.
 */
function rampIntegral(u: number): number {
  return u * u * u * (1 - u / 2);
}
