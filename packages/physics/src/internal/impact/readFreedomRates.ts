import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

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
      ? { origin: link.origin, linear: V.create(), angular: V.create() }
      : links[carrier];
    const spin: Vector = V.scale(base.angular, Math3.radians(1));
    const turn: Vector = V.subtract(
      V.scale(link.angular, Math3.radians(1)),
      spin,
    );
    const way: Vector = V.subtract(
      V.subtract(link.linear, base.linear),
      V.cross(spin, V.subtract(link.origin, base.origin)),
    );

    // Ways are measured in the reach of the axes, so that they weigh as much as turns.
    const reach: number = Math.max(...own.map((at) => V.distance(freedoms[at].place, link.origin))) ||
      1;
    const columns: readonly (readonly [turn: Vector, way: Vector])[] = own.map(
      (at) => {
        const { turns, axis, place } = freedoms[at];
        return turns
          ? [
              axis,
              V.scale(V.cross(axis, V.subtract(link.origin, place)), 1 / reach),
            ]
          : [V.create(), V.scale(axis, 1 / reach)];
      },
    );
    const size: number = own.length;
    const matrix: Float64Array = new Float64Array(size * size);
    const right: Float64Array = new Float64Array(size);
    for (const [row, [turned, moved]] of columns.entries()) {
      right[row] = V.dot(turned, turn) + V.dot(moved, way) / reach;
      for (const [column, [other, pushed]] of columns.entries())
        matrix[row * size +
          column] =
          V.dot(turned, other) + V.dot(moved, pushed);
    }
    const { solution } = eliminateRows(matrix, right, size, 1);
    for (const [row, at] of own.entries()) rates[at] = solution[row];
  }
  return rates;
}
