import { AutoMovieGeometrySurfaceTreeOperations } from "@automovie/geometry";

import { lowerSum } from "../clearance/lowerSum";
import { upperSum } from "../clearance/upperSum";
import type { ICrossingPart } from "./ICrossingPart";
import { measureCrossingPlay } from "./measureCrossingPlay";

/**
 * Visit the labels that a surface may have at the nearest place of any point up to `shift` away.
 *
 * Such a point is nearest to a triangle no farther from here than the nearest one and twice the
 * shift, and its nearest place on any triangle moves no farther than it does. So a corner may
 * count most there when its weight can still pass the others by the shift.
 *
 * @param reach Metres to the surface at the most.
 * @param visit Takes a label, some of them more than once. False ends the visit.
 * @param spend Pays for one triangle. False ends the visit.
 */
export function visitCrossingLabels(
  { tree, indices }: Pick<ICrossingPart, "tree" | "indices">,
  labels: ArrayLike<number>,
  point: readonly [number, number, number],
  reach: number,
  shift: number,
  visit: (label: number) => boolean,
  spend: () => boolean,
): void {
  AutoMovieGeometrySurfaceTreeOperations.visitSurfaceWithin(
    tree,
    point,
    upperSum(reach, 2 * shift),
    (place: number, weights: Readonly<Float64Array>): boolean => {
      if (!spend()) return false;
      const at: number = 3 * tree.order[place]!;
      const held = [0, 1, 2].map((i: number): number => labels[indices[at + i]!]!);
      if (held[0] === held[1] && held[1] === held[2]) return visit(held[0]!);
      const play: readonly number[] = measureCrossingPlay(tree.corner, 9 * place, shift);
      return held.every(
        (label: number, i: number): boolean =>
          weights.some(
            (weight: number, j: number): boolean =>
              j !== i && lowerSum(weight, -play[j]!) > upperSum(weights[i]!, play[i]!),
          ) || visit(label),
      );
    },
  );
}
