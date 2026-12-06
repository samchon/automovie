import { SURFACE_SWIM_CYCLE_PULL } from "../SURFACE_SWIM_CYCLE_PULL";
import { SURFACE_SWIM_CYCLE_ROLL } from "../SURFACE_SWIM_CYCLE_ROLL";
import { prepareSurfaceSwimPhase } from "./prepareSurfaceSwimPhase";

/**
 * The body's roll about its long axis, a whole-body rotation about the
 * hips: toward the right at the right arm's mid recovery. Degrees.
 */
export function prepareSurfaceSwimRoll(period: number): (t: number) => number {
  const phase: (t: number) => number = prepareSurfaceSwimPhase(period);
  const recovered: number =
    SURFACE_SWIM_CYCLE_PULL + (1 - SURFACE_SWIM_CYCLE_PULL) / 2;
  return (t: number): number =>
    -SURFACE_SWIM_CYCLE_ROLL *
    Math.sin(2 * Math.PI * (phase(t) - recovered + 0.25));
}
