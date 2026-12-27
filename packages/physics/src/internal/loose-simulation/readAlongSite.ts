import type { ILooseEndAlong } from "./ILooseEndAlong";
import type { ILooseEndSite } from "./ILooseEndSite";

/** The axes of the part, in which a place along its cord stands at rest. */
const STILL = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Tell the axes of a place between two points of a cord, as those of a place on points are told.
 *
 * The direction there is that of the piece on which it lies, with those of its neighbours by how near it is to
 * them. So it does not jump where the place passes a point. The points of a cord do not tell its twist, so it is the
 * one that the cord had there at rest.
 *
 * @param reach The piece on which it lies.
 * @param share How far along that piece, from 0 to 1.
 */
export function readAlongSite(
  { reaches }: ILooseEndAlong,
  { statement, root }: ILooseEndAlong.IAxes,
  reach: ILooseEndAlong.IReach,
  share: number,
): ILooseEndSite {
  const at: number = reaches.indexOf(reach);
  const before: ILooseEndAlong.IReach = reaches[(at + reaches.length -
    1) %
    reaches.length];
  const behind: ILooseEndAlong.IReach = reaches[(at + 1) % reaches.length];
  const parts: readonly (readonly [part: ILooseEndAlong.IReach, weight: number])[] = [
    [reach, 1],
    // A cut parts what was joined, and a cord that is no ring has two ends.
    ...(before.b === reach.a ? [[before, 1 - share] as const] : []),
    ...(behind.a === reach.b ? [[behind, share] as const] : []),
  ];
  const points: readonly number[] = [
    ...new Set(parts.flatMap(([{ a, b }]) => [a, b])),
  ];
  const weights: Float64Array = new Float64Array(points.length);
  const tangent: Float64Array = new Float64Array(points.length);
  const rest: Float64Array = new Float64Array(3 * points.length);
  weights[points.indexOf(reach.a)] += 1 - share;
  weights[points.indexOf(reach.b)] += share;
  for (const [part, weight] of parts)
    for (const [side, point] of [part.a, part.b].entries()) {
      const k: number = points.indexOf(point);
      tangent[k] += side === 0 ? -weight : weight;
      rest.set(part.rest.subarray(3 * side, 3 * side + 3), 3 * k);
    }
  return {
    statement,
    site: {
      points: Int32Array.from(points.keys()),
      rest,
      weights,
      tangent,
      rotation: STILL,
    },
    points,
    offset: null,
    root,
  };
}
