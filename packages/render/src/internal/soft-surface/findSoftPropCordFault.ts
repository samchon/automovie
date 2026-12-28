import type { IAutoMovieSoftBodySurface } from "@automovie/interface";

/**
 * Why a surface cannot be drawn as a cord, or null for one that can.
 *
 * @param radius One radius for all particles or one for each, metres.
 * @param twist Turn of the section at each particle, radians. Absent, none.
 * @param path Empty drawing buffers to fill during admission. Ignore them on failure.
 */
export function findSoftPropCordFault(
  { domain, bounds, mesh: { positions, indices } }: IAutoMovieSoftBodySurface,
  radius: number | readonly number[],
  twist?: readonly number[],
  path?: { points: number[]; radii: number[]; twists: number[]; widest: number },
): string | null {
  function shapeFault(): string {
    return `The line "${domain}" is not drawn: it needs an unindexed cord of at least two particles, with one positive radius or one for each particle.`;
  }
  if (
    (typeof radius !== "number" && radius.length * 3 !== positions.length) ||
    bounds !== null ||
    (indices?.length ?? 0) !== 0 ||
    positions.length < 6 ||
    positions.length % 3 !== 0
  )
    return shapeFault();
  let widest = 0;
  if (typeof radius === "number") widest = radius;
  else for (const value of radius) {
    if (value < 0) return shapeFault();
    widest = Math.max(widest, value);
    path?.radii.push(value);
  }
  if (Math.fround(widest) <= 0) return shapeFault();
  if (twist !== undefined && twist.length * 3 !== positions.length)
    return `The line "${domain}" is not drawn: its twist needs one angle for each particle.`;
  // The tube is stored in Float32, which rounds a larger number to an infinity.
  function overflow(): string {
    return `The line "${domain}" is not drawn: a particle lies beyond the range that a picture stores.`;
  }
  for (let offset = 0; offset < positions.length; offset += 3) {
    const x = positions[offset]!;
    if (Math.abs(Math.fround(x)) === Infinity) return overflow();
    const y = positions[offset + 1]!;
    if (Math.abs(Math.fround(y)) === Infinity) return overflow();
    const z = positions[offset + 2]!;
    if (Math.abs(Math.fround(z)) === Infinity) return overflow();
    if (!path) continue;
    const { points, radii, twists } = path;
    const end = points.length;
    if (end && points[end - 3] === x && points[end - 2] === y && points[end - 1] === z)
      continue;
    // Compact radii in place. The destination never passes the source particle.
    const particle = offset / 3;
    points.push(x, y, z);
    radii[end / 3] = typeof radius === "number" ? radius : radii[particle]!;
    twists.push(twist?.[particle] ?? 0);
  }
  if (path) {
    path.widest = widest;
    path.radii.length = path.points.length / 3;
  }
  return null;
}
