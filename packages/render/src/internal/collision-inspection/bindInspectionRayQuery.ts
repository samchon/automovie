import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieDetailedMeshRayHit,
  IAutoMovieInspectionRayHit,
} from "@automovie/interface";

import type { AutoMovieRenderInspection } from "../../scene/inspection/AutoMovieRenderInspection";
import type { IInspectionRaySurface } from "./IInspectionRaySurface";
import type { IInspectionRayTraversal } from "./IInspectionRayTraversal";
import { prepareInspectionRayTraversal } from "./prepareInspectionRayTraversal";
import { readInspectionRayHit } from "./readInspectionRayHit";

/** Bind repeated reads only to the frozen snapshot and its indices. */
export function bindInspectionRayQuery(
  surfaces: readonly IInspectionRaySurface[],
  triangles: number,
  skipped: string[],
): AutoMovieRenderInspection.IRayQuery {
  const traverse: IInspectionRayTraversal = prepareInspectionRayTraversal(
    surfaces,
  );
  function compare(
    a: IAutoMovieDetailedMeshRayHit,
    pathA: string,
    b: IAutoMovieDetailedMeshRayHit,
    pathB: string,
  ): number {
    return a.distance - b.distance ||
      AutoMovieGeometryText.compareCodeUnits(pathA, pathB) ||
      a.triangle - b.triangle;
  }
  function nearest(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): IAutoMovieInspectionRayHit | null {
    let best: IAutoMovieDetailedMeshRayHit | null = null;
    let owner: IInspectionRaySurface | null = null;
    traverse(
      origin,
      direction,
      maximum,
      minimum,
      (surface: IInspectionRaySurface, far: number): number => {
        const hit: IAutoMovieDetailedMeshRayHit | null = surface.caster.nearestDetailed(
          origin,
          direction,
          far,
          minimum,
          surface.options,
        );
        if (hit === null) return far;
        if (best === null || compare(hit, surface.path, best, owner!.path) < 0) {
          best = hit;
          owner = surface;
        }
        return best.distance;
      },
    );
    return best === null ? null : readInspectionRayHit(owner!, best);
  }
  function all(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): IAutoMovieInspectionRayHit[] {
    const hits: IAutoMovieInspectionRayHit[] = [];
    traverse(origin, direction, maximum, minimum, (
      surface: IInspectionRaySurface,
    ): number => {
      for (const hit of surface.caster.allHits(
        origin, direction, maximum, minimum, surface.options,
      ))
        hits.push(readInspectionRayHit(surface, hit));
      return maximum;
    });
    return hits.sort(
      (a: IAutoMovieInspectionRayHit, b: IAutoMovieInspectionRayHit): number =>
        compare(a, a.path, b, b.path),
    );
  }
  function blocked(
    origin: readonly number[],
    direction: readonly number[],
    maximum: number,
    minimum?: number,
  ): boolean {
    return traverse(
      origin,
      direction,
      maximum,
      minimum,
      (surface: IInspectionRaySurface): number | null =>
        surface.caster.blocked(
          origin,
          direction,
          maximum,
          minimum,
          surface.options,
        )
          ? null
          : maximum,
    );
  }
  return { triangles, skipped: Object.freeze(skipped), nearest, all, blocked };
}
