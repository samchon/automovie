import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { eliminateRows } from "./eliminateRows";

/**
 * Read the speed of each freedom from the speeds of the links on both of its sides.
 *
 * The freedoms that begin at one link explain together how it moves against the link
 * that carries it. A freedom whose axis the others already cover stays at 0.
 *
 * The carrier of a link is the nearest one before it that every freedom around it
 * carries too. Where there is none, the movement is read against the world.
 *
 * @returns Radians or metres per second.
 */
export function readFreedomRates(
  { links, freedoms }: AutoMoviePhysicsImpact.IBody,
): Float64Array {
  const rates: Float64Array = new Float64Array(freedoms.length);
  if (!freedoms.length) return rates;
  const groups = new Map<number, number[]>();
  const first = new Int32Array(links.length).fill(-1);
  for (const [at, { link, last }] of freedoms.entries()) {
    const group = groups.get(link);
    if (group) group.push(at);
    else groups.set(link, [at]);
    if (first[last] < 0 || first[last] > link) first[last] = link;
  }

  // Keep the predecessors outside every finished range. A range ending
  // here hides a suffix only from the next link onwards. Each link leaves
  // the stack at most once, even when ranges overlap.
  const available: number[] = [];
  for (const [index, link] of links.entries()) {
    const carrier = available.at(-1);
    const begin = first[index];
    if (begin < 0) available.push(index);
    else while (available.length && available[available.length - 1] >= begin)
      available.pop();
    const own = groups.get(index);
    if (!own) continue;
    const base = carrier === undefined
      ? { origin: link.origin, linear: AutoMovieGeometryVector3.create(), angular: AutoMovieGeometryVector3.create() }
      : links[carrier];
    const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(base.angular, AutoMovieGeometryMath.radians(1));
    const turn: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.scale(link.angular, AutoMovieGeometryMath.radians(1)),
      spin,
    );
    const way: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      AutoMovieGeometryVector3.subtract(link.linear, base.linear),
      AutoMovieGeometryVector3.cross(spin, AutoMovieGeometryVector3.subtract(link.origin, base.origin)),
    );

    // Ways are measured in the reach of the axes, so that they weigh as much as turns.
    const reach: number = Math.max(...own.map((at) => AutoMovieGeometryVector3.distance(freedoms[at].place, link.origin))) ||
      1;
    const columns: readonly (readonly [turn: IAutoMovieVector3, way: IAutoMovieVector3])[] = own.map(
      (at) => {
        const { turns, axis, place } = freedoms[at];
        return turns
          ? [
              axis,
              AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.cross(axis, AutoMovieGeometryVector3.subtract(link.origin, place)), 1 / reach),
            ]
          : [AutoMovieGeometryVector3.create(), AutoMovieGeometryVector3.scale(axis, 1 / reach)];
      },
    );
    const size: number = own.length;
    const matrix: Float64Array = new Float64Array(size * size);
    const right: Float64Array = new Float64Array(size);
    for (const [row, [turned, moved]] of columns.entries()) {
      right[row] = AutoMovieGeometryVector3.dot(turned, turn) + AutoMovieGeometryVector3.dot(moved, way) / reach;
      for (const [column, [other, pushed]] of columns.entries())
        matrix[row * size +
          column] =
          AutoMovieGeometryVector3.dot(turned, other) + AutoMovieGeometryVector3.dot(moved, pushed);
    }
    const { solution } = eliminateRows(matrix, right, size, 1);
    for (const [row, at] of own.entries()) rates[at] = solution[row];
  }
  return rates;
}
