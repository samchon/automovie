import type { IAutoMovieRigLoose } from "@automovie/interface";

/**
 * Extract the undeformed cell topology and half-thickness radius of a loose part
 * for swept-ball clearance queries, or `null` for articulated joint chains that
 * carry no point mesh of their own.
 */
export function readLooseSweepCells(
  loose: IAutoMovieRigLoose,
): {
  readonly corners: 2 | 3 | 4;
  readonly cells: Uint32Array;
  readonly radius: number;
} | null {
  if (loose.type === "joints") return null;
  if (loose.type === "sheet")
    return { corners: 3, cells: loose.triangles, radius: loose.thickness / 2 };
  if (loose.type === "volume")
    return { corners: 4, cells: loose.tetrahedra, radius: 0 };
  const count: number = loose.rest.length / 3;
  return {
    corners: 2,
    cells: Uint32Array.from(
      { length: 2 * (loose.closed ? count : count - 1) },
      (_, i): number => ((i >> 1) + (i & 1)) % count,
    ),
    radius: loose.radius,
  };
}
