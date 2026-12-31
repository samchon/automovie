import type { IJointArc } from "./IJointArc";

/**
 * Evaluate a constant-load oscillator from its initial speed and acceleration.
 *
 * Between friction events, v'' + drag v' + spring v = 0. Evaluate its matrix
 * exponential on (v, h v') and integrate the same series for displacement.
 * The caller bounds the matrix infinity norm by one. After degree 18 the
 * tail is at most 20/(19 * 19!) of the input norm, below binary64 unit roundoff.
 * Equal roots, zero damping and zero stiffness need no limiting division.
 *
 * @reference [AndroidX SpringForce](https://github.com/androidx/androidx/blob/androidx-main/dynamicanimation/dynamicanimation/src/main/java/androidx/dynamicanimation/animation/SpringForce.java)
 *   gives the three damping regimes of the same homogeneous response.
 */
export function readJointArc(
  { place, speed, acceleration, spring, drag }: Pick<IJointArc, "place" | "speed" | "acceleration" | "spring" | "drag">,
  h: number,
): readonly [place: number, speed: number] {
  const k: number = h * spring * h;
  const c: number = h * drag;
  let v: number = speed;
  let a: number = h * acceleration;
  let rate: number = v;
  let mean: number = v;
  for (let n: number = 1; n <= 18 && (v !== 0 || a !== 0); ++n) {
    const next: number = a / n;
    a = -(k * v + c * a) / n;
    v = next;
    rate += v;
    mean += v / (n + 1);
  }
  return [place + h * mean, rate];
}
