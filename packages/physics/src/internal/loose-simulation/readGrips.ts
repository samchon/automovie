import type { ILooseGrip } from "./ILooseGrip";

/**
 * Tell how a movement of a place in one direction grows with the nodes that carry the place.
 *
 * @param way Six numbers in world axes: three for the way of the place and three for a turn, which only
 *   rigid bodies have.
 * @returns The numbers of each grip in turn.
 */
export function readGrips(grips: readonly ILooseGrip[], [a, b, c, d, e, f]: readonly number[]): readonly { readonly node: number; readonly point: number; readonly numbers: readonly number[] }[] {
  return grips.map(({ node, point, share, arm }) => {
    if (!arm) return { node, point, numbers: [share * a, share * b, share * c] };
    const [x, y, z] = arm;
    return { node, point, numbers: [share * a, share * b, share * c, share * (d + y * c - z * b), share * (e + z * a - x * c), share * (f + x * b - y * a)] };
  });
}
