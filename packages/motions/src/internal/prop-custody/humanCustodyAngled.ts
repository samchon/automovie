import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The release velocity of a projectile from `point` that passes through
 * `target` when released `elevation` degrees above the horizontal, under
 * gravity `g` downward: from y = R tan θ − g R² / (2 v² cos² θ) over the
 * horizontal distance R and the rise Δy, v² = g R² / (2 cos² θ (R tan θ − Δy)).
 * Undefined when no speed reaches it (the target lies on or above the
 * release line, R tan θ ≤ Δy) or the target is straight above or below.
 */
export function humanCustodyAngled(
  point: IAutoMovieVector3,
  target: IAutoMovieVector3,
  elevation: number,
  g: number,
): IAutoMovieVector3 | undefined {
  const dx: number = target.x - point.x;
  const dz: number = target.z - point.z;
  const rise: number = target.y - point.y;
  const range: number = Math.hypot(dx, dz);
  const theta: number = (elevation * Math.PI) / 180;
  const cos: number = Math.cos(theta);
  if (range < 1e-9 || cos <= 1e-12) return undefined;
  const over: number = range * Math.tan(theta) - rise;
  if (over <= 0) return undefined;
  const speed: number = Math.sqrt((g * range * range) / (2 * cos * cos * over));
  return {
    x: speed * cos * (dx / range),
    y: speed * Math.sin(theta),
    z: speed * cos * (dz / range),
  };
}
