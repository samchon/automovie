/**
 * Find the lift of a sphere that turns in a stream, as the factor of the product of its
 * turning and its speed.
 *
 * @param speed Speed against the stream, metres per second.
 * @param turning Turning speed, radians per second.
 * @reference Sawicki, Hubbard and Stronge, How to Hit Home Runs, American Journal of
 *   Physics 71, 2003, as quoted by Nathan, The Effect of Spin on the Flight of a Baseball,
 *   American Journal of Physics 76, 2008: `1.5 S` up to `S = 0.1`, then `0.09 + 0.6 S`,
 *   measured on rough balls up to `S = 0.5`.
 */
export function liftSpin(speed: number, turning: number, radius: number, density: number): number {
  const area: number = 0.5 * density * Math.PI * radius * radius;
  if (radius * turning <= 0.1 * speed) return area * 1.5 * radius;
  return area * (0.6 * radius + (0.09 * speed) / turning);
}
