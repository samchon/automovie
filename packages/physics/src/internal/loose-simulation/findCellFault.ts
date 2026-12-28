import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ILooseFault } from "./ILooseFault";
import type { ILooseMeshes } from "./ILooseMeshes";
import { sizeCell } from "./sizeCell";

/**
 * Identify the first cell that lost its declared orientation in an accepted step.
 * Yield changes the constitutive gradient, so its determinant cannot certify
 * the orientation of the corners. This check says nothing between steps.
 */
export function findCellFault(
  volumes: ILooseMeshes["volumes"],
  places: Float64Array,
  step: number,
  second: number,
): ILooseFault | null {
  for (const { volume } of volumes) {
    const { first, orientations, mesh: { cells, parents } } = volume;
    for (let cell: number = 0; cell < orientations.length; ++cell) {
      const sign: number = orientations[cell]!;
      // Invalid reference cells have their own finding at preparation.
      if (!sign) continue;
      const at = 4 * cell;
      const six = sizeCell(
        places,
        first + cells[at]!,
        first + cells[at + 1]!,
        first + cells[at + 2]!,
        first + cells[at + 3]!,
      );
      // Signed cell volume can overflow to Infinity on large displacements.
      const bounded: boolean = !AutoMovieGeometryMath.overflowsBinary64(six);
      if (bounded && sign * six > 0) continue;
      const state = !bounded ? "had a nonfinite signed volume" : six === 0 ? "collapsed" : "inverted";
      return {
        value: second,
        reason: `In body ${volume.part.body}, tetrahedron ${cell} (source ${parents[cell]}) of volume "${volume.volume.id}" ${state} at step ${step} at second ${second}.`,
        passes: true,
      };
    }
  }
  return null;
}
