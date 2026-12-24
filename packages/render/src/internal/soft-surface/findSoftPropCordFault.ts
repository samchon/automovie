import type { IAutoMovieSoftBodySurface } from "@automovie/interface";

/**
 * Why a surface cannot be drawn as a cord, or null for one that can.
 *
 * @param radius One radius for all particles or one for each, metres.
 * @param twist Turn of the section at each particle, radians. Absent, none.
 */
export function findSoftPropCordFault(
  { domain, bounds, mesh: { positions, indices } }: IAutoMovieSoftBodySurface,
  radius: number | readonly number[],
  twist?: readonly number[],
): string | null {
  const given: readonly number[] = typeof radius === "number"
    ? [radius]
    : radius;
  if (
    Math.fround(Math.max(...given)) <= 0 ||
    given.some((value: number): boolean => value < 0) ||
    (typeof radius !== "number" && radius.length * 3 !== positions.length) ||
    bounds !== null ||
    (indices?.length ?? 0) !== 0 ||
    positions.length < 6 ||
    positions.length % 3 !== 0
  )
    return `The line "${domain}" is not drawn: it needs an unindexed cord of at least two particles, with one positive radius or one for each particle.`;
  if (
    twist !== undefined &&
    (twist.length * 3 !== positions.length || !twist.every(Number.isFinite))
  )
    return `The line "${domain}" is not drawn: its twist needs one finite angle for each particle.`;
  // The tube is stored in Float32, which rounds a larger number to an infinity.
  return Array.from(positions).some(
    (value: number): boolean => Math.abs(Math.fround(value)) === Infinity,
  )
    ? `The line "${domain}" is not drawn: a particle lies beyond the range that a picture stores.`
    : null;
}
