import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieMesh } from "@automovie/interface";

import type { GarmentPoint } from "./GarmentPoint";
import type { IGarmentDistance } from "./IGarmentDistance";
import type { IGarmentObstacle } from "./IGarmentObstacle";
import { garmentProbe } from "./garmentProbe";

/**
 * Prepare one surface for repeated queries of its nearest place.
 *
 * The normal at the nearest place tells a point's side. A fold of a sheet, or a
 * surface that overlaps itself in a narrow crease, can turn that normal inward, so a point
 * counts as inside only where the surface goes round it as well.
 *
 * @param open Whether the surface has edges, as a cloth does and the body does not.
 */
export function prepareGarmentDistance(
  { positions, indices, incidence }: Pick<IGarmentObstacle, "positions" | "indices" | "incidence">,
  open: boolean,
): IGarmentDistance {
  const mesh: IAutoMovieMesh = {
    positions:
      positions instanceof Float32Array
        ? positions
        : Array.isArray(positions)
          ? (positions as number[])
          : Array.from(positions),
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
  const { createMeshWindingQuery, createSignedMeshQuery } = AutoMovieGeometryMeshInspectionOperations;
  const nearest = createSignedMeshQuery(mesh, {
    boundary: open ? "open" : "closed",
    ...(incidence && { incidence }),
  });
  // Both readers refer to the same stationary obstacle for the life of this request.
  let winding: ((point: GarmentPoint) => { readonly inside: boolean }) | undefined;
  // Only the side is asked, and a closed surface tells it without any solid angle.
  const encloses = (point: GarmentPoint): boolean =>
    (winding ??= createMeshWindingQuery(mesh, true))(point).inside;
  const read = ((point: GarmentPoint): IGarmentDistance.INearest => {
    const { point: at, normal, distance, signedDistance } = nearest(point);
    const inside: boolean = signedDistance < 0 && encloses(point);
    const gap: number = inside ? -distance : distance;
    return {
      gap,
      at: at as unknown as GarmentPoint,
      normal: normal as unknown as GarmentPoint,
      out: (distance > TOUCH ? point.map((v, k) => (v - at[k]!) / gap) : normal) as unknown as GarmentPoint,
    };
  }) as IGarmentDistance & { [garmentProbe]: (
    point: GarmentPoint,
  ) => IGarmentDistance.IProbe
  };
  read[garmentProbe] = (point: GarmentPoint): IGarmentDistance.IProbe => {
    const { point: at, normal, distance, signedDistance } = nearest(point);
    let resolved: boolean = signedDistance >= 0;
    let resolvedGap: number = distance;
    let resolvedOut: GarmentPoint | undefined;
    const resolveGap = (): number => {
      if (!resolved) {
        resolved = true;
        resolvedGap = encloses(point) ? -distance : distance;
      }
      return resolvedGap;
    };
    const resolveOut = (): GarmentPoint => {
      if (resolvedOut === undefined) {
        const g: number = resolveGap();
        resolvedOut =
          distance > TOUCH
            ? [(point[0] - at[0]!) / g, (point[1] - at[1]!) / g, (point[2] - at[2]!) / g]
            : [normal[0]!, normal[1]!, normal[2]!];
      }
      return resolvedOut;
    };
    return { distance, signedDistance, resolveGap, resolveOut };
  };
  return read;
}

/**
 * Metres below which a point counts as on the surface, whose normal then leads out. Over a
 * shorter way the difference of both places has too few digits left for a direction. A guess.
 */
const TOUCH: number = 1e-6;
