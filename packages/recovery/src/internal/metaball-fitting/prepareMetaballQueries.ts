import {
  AutoMovieGeometryMath,
  AutoMovieGeometryMeshInspectionOperations,
  AutoMovieGeometryMeshRayQueryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieMesh,
  IAutoMovieMeshWinding,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import type { IMetaballFace } from "./IMetaballFace";
import type { IMetaballSurface } from "./IMetaballSurface";

/**
 * Prepare nearest-point, self-excluding ray and outward winding queries over
 * metaball faces using `@automovie/geometry` mesh query structures.
 */
export function prepareMetaballQueries(
  faces: IMetaballFace[],
): Pick<IMetaballSurface, "distance" | "nearest" | "ray" | "inside" | "diameter" | "low" | "high"> {
  const count: number = faces.length;
  const positions: number[] = new Array<number>(9 * count);
  const indices: Uint32Array = new Uint32Array(3 * count);
  const faceOrdinals: Map<IMetaballFace, number> = new Map();
  let lo0: number = Infinity;
  let lo1: number = Infinity;
  let lo2: number = Infinity;
  let hi0: number = -Infinity;
  let hi1: number = -Infinity;
  let hi2: number = -Infinity;
  for (let i: number = 0; i < count; ++i) {
    const face: IMetaballFace = faces[i]!;
    faceOrdinals.set(face, i);
    const a: AutoMovieVector3Tuple = face.a;
    const b: AutoMovieVector3Tuple = face.b;
    const c: AutoMovieVector3Tuple = face.c;
    const ax: number = a[0];
    const ay: number = a[1];
    const az: number = a[2];
    const bx: number = b[0];
    const by: number = b[1];
    const bz: number = b[2];
    const cx: number = c[0];
    const cy: number = c[1];
    const cz: number = c[2];
    const po: number = 9 * i;
    positions[po] = ax;
    positions[po + 1] = ay;
    positions[po + 2] = az;
    positions[po + 3] = bx;
    positions[po + 4] = by;
    positions[po + 5] = bz;
    positions[po + 6] = cx;
    positions[po + 7] = cy;
    positions[po + 8] = cz;
    const io: number = 3 * i;
    indices[io] = io;
    indices[io + 1] = io + 1;
    indices[io + 2] = io + 2;
    if (ax < lo0) lo0 = ax;
    if (bx < lo0) lo0 = bx;
    if (cx < lo0) lo0 = cx;
    if (ay < lo1) lo1 = ay;
    if (by < lo1) lo1 = by;
    if (cy < lo1) lo1 = cy;
    if (az < lo2) lo2 = az;
    if (bz < lo2) lo2 = bz;
    if (cz < lo2) lo2 = cz;
    if (ax > hi0) hi0 = ax;
    if (bx > hi0) hi0 = bx;
    if (cx > hi0) hi0 = cx;
    if (ay > hi1) hi1 = ay;
    if (by > hi1) hi1 = by;
    if (cy > hi1) hi1 = cy;
    if (az > hi2) hi2 = az;
    if (bz > hi2) hi2 = bz;
    if (cz > hi2) hi2 = cz;
  }
  const low: number[] = [lo0, lo1, lo2];
  const high: number[] = [hi0, hi1, hi2];
  const diameter: number = AutoMovieGeometryMath.hypot(
    hi0 - lo0,
    hi1 - lo1,
    hi2 - lo2,
  );
  const mesh: IAutoMovieMesh = {
    positions,
    indices,
    normals: null,
    uvs: null,
    skin: null,
  };
  const nearestSurface: (
    point: ArrayLike<number>,
  ) => AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint | null =
    AutoMovieGeometryMeshInspectionOperations.prepareNearestSurfacePoint(
      positions,
      indices,
    );
  const rayCaster: IAutoMovieDetailedMeshRayCaster =
    AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh);
  const windingQuery: (point: readonly number[]) => IAutoMovieMeshWinding =
    AutoMovieGeometryMeshInspectionOperations.createMeshWindingQuery(mesh);

  function distance(p: AutoMovieVector3Tuple): number {
    return nearestSurface(p)?.distance ?? Infinity;
  }

  function nearest(p: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    const found: AutoMovieGeometryMeshInspectionOperations.INearestSurfacePoint | null =
      nearestSurface(p);
    return found === null ? [p[0], p[1], p[2]] : found.point;
  }

  function ray(face: IMetaballFace, direction: AutoMovieVector3Tuple): number {
    const excluded: number | undefined = faceOrdinals.get(face);
    const hit: number | null = rayCaster.nearest(
      face.centroid,
      direction,
      Infinity,
      Number.MIN_VALUE,
      excluded === undefined
        ? undefined
        : {
            acceptTriangle: (triangle: number): boolean =>
              triangle !== excluded,
          },
    );
    return hit === null ? Infinity : hit;
  }

  function inside(p: AutoMovieVector3Tuple): boolean {
    if (
      p[0] < lo0 || p[0] > hi0 ||
      p[1] < lo1 || p[1] > hi1 ||
      p[2] < lo2 || p[2] > hi2
    )
      return false;
    const result: IAutoMovieMeshWinding = windingQuery(p);
    return !result.surface && result.winding > 0.5;
  }

  return {
    distance,
    nearest,
    ray,
    inside,
    diameter,
    low,
    high,
  };
}
