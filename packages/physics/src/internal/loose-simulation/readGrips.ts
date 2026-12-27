import type { ILooseGrip } from "./ILooseGrip";
import { passPush } from "./passPush";
import { turnSwing } from "./turnSwing";

/**
 * Tell how a movement of a place in one direction grows with the nodes that carry the place.
 *
 * What carries the place through a frame of a rule gets the way as `passPush` hands it on.
 *
 * @param way Six numbers in world axes: three for the way of the place and three for a turn, which only
 *   rigid bodies have, and points that tell the axes of the place.
 * @returns The numbers of each grip in turn.
 */
export function readGrips(
  grips: readonly ILooseGrip[],
  way: readonly number[],
): readonly { readonly node: number; readonly point: number; readonly numbers: readonly number[] }[] {
  return grips.map(({ node, point, share, arm, swing, passes = [] }) => {
    const own: readonly number[] = passes.reduce<readonly number[]>((
      push,
      pass,
    ) => passPush(pass, push), way);
    const [a, b, c, d, e, f]: readonly number[] = own;
    if (swing) {
      const turned: readonly [number, number, number] = turnSwing(swing, own);
      return {
        node,
        point,
        numbers: point < 0
          ? [0, 0, 0, ...turned]
          : [
              share * a + turned[0],
              share * b + turned[1],
              share * c + turned[2],
            ],
      };
    }
    if (!arm)
      return { node, point, numbers: [share * a, share * b, share * c] };
    const [x, y, z] = arm;
    return {
      node,
      point,
      numbers: [
        share * a,
        share * b,
        share * c,
        share * (d + y * c - z * b),
        share * (e + z * a - x * c),
        share * (f + x * b - y * a),
      ],
    };
  });
}
