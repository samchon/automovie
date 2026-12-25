import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";

/**
 * Prepare one surface for repeated queries of its nearest place.
 *
 * The normal at the nearest place tells a point's side. A fold of a cloth, or skin
 * that overlaps itself as in the groin, can turn that normal inward, so a point
 * counts as inside only where the surface goes round it as well.
 *
 * @param open Whether the surface has edges, as a cloth does and the body does not.
 */
export function prepareGarmentDistance(
  { positions, indices }: { positions: ArrayLike<number>; indices: ArrayLike<number> },
  open: boolean,
  ops: Pick<
    typeof AutoMovieGeometryMeshInspectionOperations,
    "createMeshWindingQuery" | "createSignedMeshQuery"
  > = AutoMovieGeometryMeshInspectionOperations,
): (point: GarmentPoint) => IGarmentNearest {
  const mesh: IAutoMovieMesh = {
    positions:
      positions instanceof Float32Array
        ? positions
        : Array.isArray(positions)
          ? (positions as number[])
          : Float32Array.from(positions),
    indices:
      indices instanceof Uint32Array || indices instanceof Uint16Array
        ? indices
        : Array.isArray(indices)
          ? (indices as number[])
          : Uint32Array.from(indices),
    normals: null,
    uvs: null,
    skin: null,
  };
  const { createMeshWindingQuery, createSignedMeshQuery } = ops;
  const nearest = createSignedMeshQuery(mesh, {
    boundary: open ? "open" : "closed",
  });
  const winding = createMeshWindingQuery(mesh);
  return (point) => {
    const { point: at, normal, distance, signedDistance } = nearest(point);
    const inside: boolean = signedDistance < 0 && winding(point).inside;
    const gap: number = inside ? -distance : distance;
    return {
      gap,
      at: at as unknown as GarmentPoint,
      normal: normal as unknown as GarmentPoint,
      out: (distance > TOUCH ? point.map((v, k) => (v - at[k]!) / gap) : normal) as unknown as GarmentPoint,
    };
  };
}

/**
 * Metres below which a point counts as on the surface, whose normal then leads out. Over a
 * shorter way the difference of both places has too few digits left for a direction. A guess.
 */
const TOUCH: number = 1e-6;

/** The nearest place of a surface to a point. */
interface IGarmentNearest {
  /** Metres to it, negative from inside. */
  readonly gap: number;
  readonly at: GarmentPoint;
  /** Unit normal of the surface there. */
  readonly normal: GarmentPoint;
  /** Unit way that leads out from the surface through the point. */
  readonly out: GarmentPoint;
}
