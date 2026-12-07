import { AutoMovieEngineText } from "@automovie/engine";
import type {
  IAutoMovieInspectionPick,
  IAutoMovieInspectionPickHit,
  IAutoMovieMeshRayHit,
} from "@automovie/interface";
import * as THREE from "three";

import type { InspectionSurfacesResult } from "../collision-inspection/InspectionSurfacesResult";
import { drawsOpaque } from "../collision-inspection/drawsOpaque";
import { isInspectionTriangleDrawn } from "../collision-inspection/isInspectionTriangleDrawn";
import { snapshotInspectionSurfaces } from "../collision-inspection/snapshotInspectionSurfaces";
import type { IInspectionFrameRay } from "./IInspectionFrameRay";
import type { IPickInspectionOrdered } from "./IPickInspectionOrdered";
import type { IPickInspectionProps } from "./IPickInspectionProps";
import { boneAt } from "./boneAt";
import { frameInspectionRay } from "./frameInspectionRay";

/**
 * Report every drawn surface under one point of a camera's frame, nearest
 * first.
 *
 * The ray through the point runs from the near plane to the far plane. Each
 * visible mesh on the camera's layers whose posed world box the ray meets is
 * snapshotted by `snapshotInspectionSurfaces`, transparent triangles included,
 * and its hits are enumerated by asking the engine's ray caster for the nearest
 * triangle again with every triangle already hit excluded. A triangle its
 * material culls from the ray's side is not drawn there and is passed. A ray across an
 * edge meets both triangles at one travel; two hits of one mesh within 32 ulps
 * of travel count once, keeping the first. Hits are ordered by view depth,
 * then path, then triangle, so every host reports one sequence.
 *
 * A skinned mesh's hit names the bone whose skin weights, blended across the
 * hit triangle by the barycentric coordinates of the hit, are largest, the
 * lower bone index winning a tie.
 */
export function pickInspection(
  props: IPickInspectionProps,
): IAutoMovieInspectionPick {
  const { scene, camera, point }: IPickInspectionProps = props;
  const ray: IInspectionFrameRay | null = frameInspectionRay(
    camera,
    2 * point.u - 1,
    1 - 2 * point.v,
  );
  if (ray === null) return { point: { ...point }, hits: [], skipped: [] };

  const line: THREE.Ray = new THREE.Ray(
    new THREE.Vector3(...ray.origin),
    new THREE.Vector3(...ray.direction),
  );
  const snapshot: InspectionSurfacesResult =
    snapshotInspectionSurfaces({
      scene,
      camera,
      admit: (box: THREE.Box3): boolean => line.intersectsBox(box),
      opaqueOnly: false,
      triangleBudget: Number.MAX_SAFE_INTEGER,
    });
  // An unbounded budget never refuses.
  if (!snapshot.success) return { point: { ...point }, hits: [], skipped: [] };

  const hits: IPickInspectionOrdered[] = [];
  const at: THREE.Vector3 = new THREE.Vector3();
  for (const surface of snapshot.value.surfaces) {
    const excluded: Set<number> = new Set<number>();
    let previous: number | null = null;
    for (;;) {
      const hit: IAutoMovieMeshRayHit | null = surface.caster.nearestHit(
        ray.origin,
        ray.direction,
        ray.travel,
        0,
        { excludedTriangles: excluded },
      );
      if (hit === null) break;
      excluded.add(hit.triangle);
      // A triangle culled from this side is not drawn at the point.
      if (
        !isInspectionTriangleDrawn(surface, hit.triangle, ray.direction)
      )
        continue;
      if (
        previous !== null &&
        hit.distance - previous <=
          32 * Number.EPSILON * Math.max(1, hit.distance)
      )
        continue;
      previous = hit.distance;
      line.at(hit.distance, at);
      const material: THREE.Material = surface.materials[hit.triangle]!;
      hits.push({
        triangle: hit.triangle,
        hit: {
          path: surface.path,
          node: surface.node,
          bone: boneAt(surface, hit.triangle, at),
          material: material.name === "" ? null : material.name,
          materialType: material.type,
          opaque: drawsOpaque(material),
          depth: ray.depth(at),
          point: { x: at.x, y: at.y, z: at.z },
        },
      });
    }
  }
  hits.sort(
    (a: IPickInspectionOrdered, b: IPickInspectionOrdered): number =>
      a.hit.depth - b.hit.depth ||
      AutoMovieEngineText.compareCodeUnits(a.hit.path, b.hit.path) ||
      a.triangle - b.triangle,
  );
  return {
    point: { ...point },
    hits: hits.map(
      (entry: IPickInspectionOrdered): IAutoMovieInspectionPickHit => entry.hit,
    ),
    skipped: snapshot.value.skipped,
  };
}
