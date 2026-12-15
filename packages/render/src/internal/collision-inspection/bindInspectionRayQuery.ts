import { AutoMovieCoreGeometry, AutoMovieCoreText } from "@automovie/core";
import type {
  IAutoMovieDetailedMeshRayCaster,
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieInspectionRayHit,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/AutoMovieRenderInspection";
import type { IInspectionRaySurface } from "./IInspectionRaySurface";
import { readInspectionRayHit } from "./readInspectionRayHit";

/** Bind repeated reads only to the frozen snapshot and its indices. */
export function bindInspectionRayQuery(
  surfaces: readonly IInspectionRaySurface[],
  triangles: number,
  skipped: string[],
): AutoMovieRenderInspection.IRayQuery {
  // An empty scene still uses the core caster's ray admission rules.
  const empty: IAutoMovieDetailedMeshRayCaster | null = surfaces.length === 0
    ? AutoMovieCoreGeometry.createMeshRayCaster({
        positions: [], indices: null, normals: null, uvs: null, skin: null,
      })
    : null;
  function compare(
    a: IAutoMovieDetailedMeshRayHit,
    pathA: string,
    b: IAutoMovieDetailedMeshRayHit,
    pathB: string,
  ): number {
    return a.distance - b.distance ||
      AutoMovieCoreText.compareCodeUnits(pathA, pathB) ||
      a.triangle - b.triangle;
  }
  function nearest(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): IAutoMovieInspectionRayHit | null {
    empty?.blocked(origin, direction, maximum, minimum);
    let best: IAutoMovieDetailedMeshRayHit | null = null;
    let owner: IInspectionRaySurface | null = null;
    for (const surface of surfaces) {
      const hit: IAutoMovieDetailedMeshRayHit | null = surface.caster.nearestDetailed(
        origin, direction, best?.distance ?? maximum, minimum, surface.options,
      );
      if (hit === null) continue;
      if (best === null || compare(hit, surface.path, best, owner!.path) < 0) {
        best = hit;
        owner = surface;
      }
    }
    return best === null ? null : readInspectionRayHit(owner!, best);
  }
  function all(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): IAutoMovieInspectionRayHit[] {
    empty?.blocked(origin, direction, maximum, minimum);
    const hits: IAutoMovieInspectionRayHit[] = [];
    for (const surface of surfaces)
      for (const hit of surface.caster.allHits(
        origin, direction, maximum, minimum, surface.options,
      ))
        hits.push(readInspectionRayHit(surface, hit));
    return hits.sort((a, b): number => compare(a, a.path, b, b.path));
  }
  function blocked(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): boolean {
    if (empty !== null) return empty.blocked(origin, direction, maximum, minimum);
    for (const surface of surfaces)
      if (surface.caster.blocked(origin, direction, maximum, minimum, surface.options))
        return true;
    return false;
  }
  return { triangles, skipped: Object.freeze(skipped), nearest, all, blocked };
}
