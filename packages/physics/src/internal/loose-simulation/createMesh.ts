import type {
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigLooseVolume,
} from "@automovie/interface";

import type { ILooseMesh } from "./ILooseMesh";

/** Write the points and the cells of a loose part as its rig declares them. */
export function createMesh(
  matter: IAutoMovieRigLooseCord | IAutoMovieRigLooseSheet | IAutoMovieRigLooseVolume,
): ILooseMesh {
  const count: number = matter.rest.length / 3;
  function line(closed: boolean): Uint32Array {
    return Uint32Array.from(
      { length: 2 * (closed ? count : count - 1) },
      (_, k) => Math.ceil(k / 2) % count,
    );
  }
  const cells: Uint32Array = matter.type === "cord"
    ? line(matter.closed)
    : matter.type === "sheet"
      ? matter.triangles.slice()
      : matter.tetrahedra.slice();
  const size: number = matter.type === "cord"
    ? 2
    : matter.type === "sheet"
      ? 3
      : 4;
  return {
    count,
    cells,
    sides: [],
    laid: [],
    parted: [],
    parents: Uint32Array.from(
      { length: cells.length / size },
      (_, cell) => cell,
    ),
    points: Uint32Array.from({ length: 3 * count }, (_, k) => Math.floor(k / 3)),
    weights: Float64Array.from({ length: 3 * count }, (_, k) => (k % 3 === 0
      ? 1
      : 0)),
  };
}
