import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRigLooseSheet,
} from "@automovie/interface";

import type { ILooseFacet } from "./ILooseFacet";
import type { ILooseMatter } from "./ILooseMatter";
import { isLaidFlat } from "./isLaidFlat";

const { cross, dot, sub } = AutoMovieGeometrySolidVector;

/**
 * Lay the triangles of a sheet as they are without strain.
 *
 * One that states its flat pieces has each triangle in the plane of its piece. A point at a seam so
 * lies in several places, one for each triangle. A triangle that a cut has made is a part of the
 * one that the rig declares and takes its place there.
 */
export function layFacets(
  sheet: IAutoMovieRigLooseSheet,
  { mesh: { cells, parents, points, weights }, rest }: Pick<ILooseMatter, "mesh" | "rest">,
): readonly ILooseFacet[] {
  const { triangles } = sheet;
  const flat: Float64Array | null = isLaidFlat(sheet) ? sheet.flat! : null;
  function lay(cell: number, corner: number): AutoMovieVector3Tuple {
    const point: number = cells[3 * cell + corner];
    if (!flat)
      return [rest[3 * point], rest[3 * point + 1], rest[3 * point + 2]];
    const parent: number = 3 * parents[cell];
    let [x, y]: [number, number] = [0, 0];
    for (let from: number = 3 * point; from < 3 * point + 3; ++from) {
      if (weights[from] === 0) continue;
      const source = points[from];
      let own: number = 0;
      while (own < 3 && triangles[parent + own] !== source) ++own;
      if (own === 3) continue;
      x += weights[from] * flat[2 * (parent + own)];
      y += weights[from] * flat[2 * (parent + own) + 1];
    }
    return [x, y, 0];
  }
  return Array.from(parents, (_, cell): ILooseFacet => {
    const corners: ILooseFacet["corners"] = [
      lay(cell, 0),
      lay(cell, 1),
      lay(cell, 2),
    ];
    const wide: AutoMovieVector3Tuple = cross(
      sub(corners[1], corners[0]),
      sub(corners[2], corners[0]),
    );
    const twice: number = Math.sqrt(dot(wide, wide));
    return {
      points: [cells[3 * cell], cells[3 * cell + 1], cells[3 * cell + 2]],
      corners,
      area: twice / 2,
      normal: twice > 0
        ? [wide[0] / twice, wide[1] / twice, wide[2] / twice]
        : [0, 0, 0],
    };
  });
}
