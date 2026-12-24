/**
 * Find the push of a stream on a sphere for each metre per second, beside the slow
 * resistance that grows with the speed itself.
 *
 * @param stated Coefficient of the solid, or `null` for that of a smooth sphere.
 * @reference White, Viscous Fluid Flow, 2nd edition, 1991:
 *   `24 / Re + 6 / (1 + √Re) + 0.4`, within a tenth for a Reynolds number below 200,000.
 */
export function pushRound(
  speed: number,
  radius: number,
  density: number,
  viscosity: number,
  stated: number | null,
): number {
  if (speed === 0) return 0;
  const root: number = viscosity === 0
    ? Infinity
    : Math.sqrt((2 * density * speed * radius) / viscosity);
  return 0.5 *
    density *
    (stated ??
    0.4 + 6 / (1 +
    root)) *
    Math.PI *
    radius *
    radius *
    speed;
}
