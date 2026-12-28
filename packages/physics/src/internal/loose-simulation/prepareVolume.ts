import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieRigLooseVolume,
} from "@automovie/interface";

import type { IFindingReport } from "../findings/IFindingReport";
import type { ILooseMatter } from "./ILooseMatter";
import type { ILooseVolume } from "./ILooseVolume";

const { cross, dot, sub } = AutoMovieGeometrySolidVector;

/**
 * Read what the shape of a volume without strain tells: the size of each tetrahedron, and how its
 * corners make up its change of shape. Either order of the corners serves.
 *
 * @reference Macklin and Müller, A constraint-based formulation of stable Neo-Hookean materials,
 *   MIG 2021, section 3: the change of shape from the rest matrix of a tetrahedron.
 */
export function prepareVolume(
  report: IFindingReport,
  matter: ILooseMatter,
  volume: IAutoMovieRigLooseVolume,
): ILooseVolume {
  const { part: { body, loose }, mesh: { cells, parents }, rest } = matter;
  const sizes: Float64Array = new Float64Array(parents.length);
  const orientations = new Int8Array(parents.length);
  const slopes: Float64Array = new Float64Array(12 * parents.length);
  for (let cell: number = 0; cell < parents.length; ++cell) {
    const [a, b, c, d]: readonly AutoMovieVector3Tuple[] = [0, 1, 2, 3].map(
      (corner) => {
        const point: number = 3 * cells[4 * cell + corner];
        return [rest[point], rest[point + 1], rest[point + 2]];
      },
    );
    const [u, v, w]: readonly AutoMovieVector3Tuple[] = [
      sub(b, a),
      sub(c, a),
      sub(d, a),
    ];
    const turns: readonly AutoMovieVector3Tuple[] = [
      cross(v, w),
      cross(w, u),
      cross(u, v),
    ];
    const six: number = dot(u, turns[0]);
    sizes[cell] = Math.abs(six) / 6;
    // Signed volume can overflow to Infinity on huge coordinates; only bounded nonzero cells have valid slopes.
    if (AutoMovieGeometryMath.overflowsBinary64(six) || six === 0) continue;
    orientations[cell] = Math.sign(six);
    for (const [k, turn] of turns.entries())
      for (let axis: number = 0; axis < 3; ++axis) {
        slopes[12 * cell + 3 * (k + 1) + axis] = turn[axis] / six;
        slopes[12 * cell + axis] -= turn[axis] / six;
      }
  }
  const empty: readonly number[] = [...sizes].flatMap(
    (size, cell) => (size > 0 && size < Infinity ? [] : [cell]),
  );
  if (empty.length > 0)
    report.tell("range", [body, loose!, ...empty], "tetrahedra with a volume", `Tetrahedra ${empty.join(", ")} of volume "${volume.id}" of body ${body} have no volume at rest. They have no mass and resist nothing.`, "Leave them out, or keep their corners apart.");
  return { ...matter, volume, sizes, slopes, orientations };
}
