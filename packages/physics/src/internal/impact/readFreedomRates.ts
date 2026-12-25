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
  for (const [index, link] of links.entries()) {
    const own: readonly number[] = freedoms.flatMap(
      (one, at) => (one.link === index ? [at] : []),
    );
    if (!own.length) continue;
    let carrier: number = index - 1;
    for (;;) {
      const aside: AutoMoviePhysicsImpact.IFreedom | undefined = freedoms.find(
        (one) => one.link <= carrier && one.last >= carrier && one.last < index,
      );
      if (!aside) break;
      carrier = aside.link - 1;
    }
    const still: Pick<AutoMoviePhysicsImpact.ILink, "origin" | "linear" | "angular"> = {
      origin: link.origin,
      linear: V.create(),
      angular: V.create(),
    };
    const base = carrier < 0 ? still : links[carrier];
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
